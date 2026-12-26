"""Deterministic, non-executing registry for skill and tool definitions."""

from __future__ import annotations

from dataclasses import dataclass, field
from copy import deepcopy
from enum import IntEnum
import math
from pathlib import Path
from typing import Any, Iterable, Mapping


class RegistryError(ValueError):
    """A registry entry or resolution request violates the registry contract."""


class Permission(IntEnum):
    READ = 1
    PROPOSE = 2
    EXECUTE = 3

    @classmethod
    def parse(cls, value: "Permission | str") -> "Permission":
        if isinstance(value, cls):
            return value
        try:
            return cls[str(value).upper()]
        except KeyError as exc:
            raise RegistryError(f"unknown permission: {value!r}") from exc


@dataclass(frozen=True)
class Definition:
    id: str
    version: str
    capability: str
    permission: Permission | str
    input_schema: Mapping[str, Any] = field(default_factory=dict)
    output_schema: Mapping[str, Any] = field(default_factory=dict)
    allowed_roots: tuple[str | Path, ...] = ()
    timeout: float = 30.0
    available: bool = True

    def __post_init__(self) -> None:
        if not isinstance(self.id, str) or not self.id or not self.id.strip():
            raise RegistryError("definition ID is required")
        if not isinstance(self.version, str) or not self.version or not self.version.strip():
            raise RegistryError(f"version is required for {self.id}")
        if not isinstance(self.capability, str) or not self.capability or not self.capability.strip():
            raise RegistryError(f"capability is required for {self.id}")
        object.__setattr__(self, "permission", Permission.parse(self.permission))
        if type(self.available) is not bool:
            raise RegistryError('expected boolean availability')
        if isinstance(self.timeout, bool) or not isinstance(self.timeout, (int, float)) or not math.isfinite(self.timeout) or self.timeout <= 0:
            raise RegistryError(f"timeout must be positive for {self.id}")
        for name, schema in (("input_schema", self.input_schema), ("output_schema", self.output_schema)):
            if not isinstance(schema, Mapping):
                raise RegistryError(f"{name} must be a mapping for {self.id}")
            # Snapshot metadata so caller mutation cannot change registry behavior.
            object.__setattr__(self, name, deepcopy(dict(schema)))
        roots = tuple(Path(root) for root in self.allowed_roots)
        object.__setattr__(self, "allowed_roots", roots)


@dataclass(frozen=True)
class Requirement:
    id: str
    version: str
    permission: Permission | str
    paths: tuple[str | Path, ...] = ()
    timeout: float | None = None

    def __post_init__(self) -> None:
        if not isinstance(self.id, str) or not self.id.strip() or not isinstance(self.version, str) or not self.version.strip():
            raise RegistryError("requirement ID and version are required")
        object.__setattr__(self, "permission", Permission.parse(self.permission))
        object.__setattr__(self, "paths", tuple(Path(path) for path in self.paths))
        if self.timeout is not None and (
            isinstance(self.timeout, bool) or not isinstance(self.timeout, (int, float))
            or not math.isfinite(self.timeout) or self.timeout <= 0
        ):
            raise RegistryError("requirement timeout must be positive and finite")


@dataclass(frozen=True)
class Resolved:
    definition: Definition
    permission: Permission
    paths: tuple[Path, ...]
    timeout: float


class Registry:
    def __init__(self, definitions: Iterable[Definition] = ()) -> None:
        self._definitions: dict[str, Definition] = {}
        for definition in definitions:
            self.register(definition)

    def register(self, definition: Definition) -> None:
        if definition.id in self._definitions:
            raise RegistryError(f"duplicate ID: {definition.id}")
        self._definitions[definition.id] = definition

    def get(self, identifier: str) -> Definition:
        try:
            return self._definitions[identifier]
        except KeyError as exc:
            raise RegistryError(f"missing ID: {identifier}") from exc

    def resolve(self, requirements: Iterable[Requirement | Mapping[str, Any]]) -> tuple[Resolved, ...]:
        """Resolve requests in input order, enforcing permission intersection and bounds."""
        resolved: list[Resolved] = []
        seen: set[str] = set()
        for raw in requirements:
            req = raw if isinstance(raw, Requirement) else Requirement(**raw)
            if req.id in seen:
                raise RegistryError(f"duplicate requirement ID: {req.id}")
            seen.add(req.id)
            definition = self.get(req.id)
            if definition.version != req.version:
                raise RegistryError(f"version mismatch for {req.id}: expected {definition.version}, got {req.version}")
            if not definition.available:
                raise RegistryError(f"unavailable: {req.id}")
            # The task may narrow the grant, never expand it.
            if req.permission > definition.permission:
                raise RegistryError(f"permission escalation for {req.id}")
            try:
                roots = tuple(root.resolve(strict=True) for root in definition.allowed_roots)
            except (OSError, RuntimeError) as exc:
                raise RegistryError(f"invalid or missing allowed root for {req.id}") from exc
            paths: list[Path] = []
            for candidate in req.paths:
                try:
                    canonical = candidate.resolve(strict=True)
                except (OSError, RuntimeError) as exc:
                    raise RegistryError(f"invalid or missing path: {candidate}") from exc
                if not any(canonical == root or root in canonical.parents for root in roots):
                    raise RegistryError(f"path outside allowed roots: {candidate}")
                paths.append(canonical)
            timeout = definition.timeout if req.timeout is None else req.timeout
            if isinstance(timeout, bool) or not isinstance(timeout, (int, float)) or not math.isfinite(timeout) or timeout <= 0 or timeout > definition.timeout:
                raise RegistryError(f"timeout outside bounds for {req.id}")
            resolved.append(Resolved(definition, req.permission, tuple(paths), float(timeout)))
        return tuple(resolved)


SkillDefinition = Definition
ToolDefinition = Definition
