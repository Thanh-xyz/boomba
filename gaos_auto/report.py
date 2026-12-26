"""Human-readable projection of a verified local report. Keep OCR as plain text."""
import json


def summary(report):
    live = report['status']=='DONE'
    lines = ['GAOS · '+report['status']+' · PROPOSE', report['objective'], '',
             'Mã: '+report['id'], 'Gói công cụ: '+report['bundle']]
    for key, (name, sha) in report['inputs'].items():
        lines.append(f'{key}: {name} · SHA-256 {sha}')
    if live:
        writer = report['answers']['writer']
        lines.extend(['', 'TỔNG HỢP', writer['note'], '', 'GIỚI HẠN', writer['limitations'],
                      '', f"KIỂM TRA · bản {report['revision']}"])
        for role in ('reviewer', 'qa', 'integration'):
            answer = report['answers'][role]
            lines.append(f"{role} · {answer['verdict']}: {answer['note']}")
    else:
        lines.extend(['', 'Đã kiểm tra bằng công cụ tại máy. Chưa có review độc lập.'])
    lines.extend(report['notes'])
    lines.extend(['', 'SỐ ĐO VÀ BẢN GHI'])
    for key, receipt in report['tools'].items():
        tool = receipt['brief']['tool']
        lines.append(f'[{key}] {tool}')
        if tool == 'ocr':
            lines.append('OCR có thể đọc sai. Đối chiếu với ảnh gốc trước khi dùng.')
        lines.append(json.dumps(receipt['result'], ensure_ascii=False, indent=2))
    return '\n'.join(lines)+'\n'
