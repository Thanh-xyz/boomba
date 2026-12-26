import tempfile
import unittest
import math
from pathlib import Path

from gaos_skills.registry import Definition, Permission, Registry, RegistryError, Requirement


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.allowed = self.root / "allowed"
        self.allowed.mkdir()
        (self.allowed / "input.txt").write_text("ok", encoding="utf-8")
        self.registry = Registry([
            Definition("reader", "1.2", "filesystem.read", Permission.READ,
                       {"type": "object"}, {"type": "string"}, (self.allowed,), 5),
            Definition("draft", "2", "proposal", "PROPOSE", available=True),
            Definition("offline", "1", "fixture", "EXECUTE", available=False),
        ])

    def tearDown(self):
        self.temp.cleanup()

    def test_resolves_deterministically_and_narrows_grant(self):
        reqs = [Requirement("reader", "1.2", "READ", (self.allowed / "input.txt",), 3)]
        first = self.registry.resolve(reqs)
        second = self.registry.resolve(reqs)
        self.assertEqual(first, second)
        self.assertEqual(first[0].permission, Permission.READ)
        self.assertEqual(first[0].paths, ((self.allowed / "input.txt").resolve(),))
        self.assertEqual(first[0].timeout, 3.0)

    def test_missing_duplicate_and_version_mismatch_rejected(self):
        for reqs in ([Requirement("missing", "1", "READ")],
                     [Requirement("reader", "1.2", "READ"), Requirement("reader", "1.2", "READ")],
                     [Requirement("reader", "9", "READ")]):
            with self.subTest(reqs=reqs), self.assertRaises(RegistryError):
                self.registry.resolve(reqs)
        with self.assertRaises(RegistryError):
            Registry([Definition("x", "1", "a", "READ"), Definition("x", "2", "b", "READ")])

    def test_permission_unavailable_and_timeout_rejected(self):
        failures = [Requirement("reader", "1.2", "EXECUTE"),
                    Requirement("offline", "1", "EXECUTE"),
                    Requirement("reader", "1.2", "READ", timeout=6)]
        for req in failures:
            with self.subTest(req=req), self.assertRaises(RegistryError):
                self.registry.resolve([req])
        with self.assertRaises(RegistryError):
            Requirement("reader", "1.2", "READ", timeout=0)

    def test_scope_escape_and_symlink_escape_rejected(self):
        outside = self.root / "outside.txt"
        outside.write_text("no", encoding="utf-8")
        link = self.allowed / "escape"
        try:
            link.symlink_to(outside)
        except OSError:
            self.skipTest("symlinks unavailable")
        for path in (outside, link):
            with self.subTest(path=path), self.assertRaises(RegistryError):
                self.registry.resolve([Requirement("reader", "1.2", "READ", (path,))])

    def test_schema_metadata_is_retained_and_snapshotted(self):
        schema = {"type": "object", "properties": {"name": {"type": "string"}}}
        item = Definition("meta", "1", "tool", "PROPOSE", schema, {"type": "null"})
        schema["type"] = "array"
        resolved = Registry([item]).resolve([Requirement("meta", "1", "READ")])[0]
        self.assertEqual(resolved.definition.input_schema["type"], "object")
        self.assertEqual(resolved.definition.output_schema["type"], "null")

    def test_invalid_metadata_and_timeouts_rejected(self):
        for kwargs in (
            {"input_schema": None}, {"output_schema": []}, {"timeout": math.inf},
            {"timeout": math.nan}, {"timeout": True},
        ):
            with self.subTest(kwargs=kwargs), self.assertRaises(RegistryError):
                Definition("bad", "1", "tool", "READ", **kwargs)
        for timeout in (0, -1, math.inf, math.nan, True):
            with self.subTest(timeout=timeout), self.assertRaises(RegistryError):
                Requirement("reader", "1.2", "READ", timeout=timeout)

    def test_broken_allowed_root_is_rejected(self):
        missing = self.root / "does-not-exist"
        registry = Registry([Definition("broken", "1", "read", "READ", allowed_roots=(missing,))])
        with self.assertRaises(RegistryError):
            registry.resolve([Requirement("broken", "1", "READ")])

    def test_permission_can_only_stay_or_narrow(self):
        for requested in ("READ", "PROPOSE"):
            result = self.registry.resolve([Requirement("draft", "2", requested)])[0]
            self.assertEqual(result.permission.name, requested)
        with self.assertRaises(RegistryError):
            self.registry.resolve([Requirement("reader", "1.2", "PROPOSE")])


if __name__ == "__main__":
    unittest.main()
