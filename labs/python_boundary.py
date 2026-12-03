"""PRAKTIKA: исправь только условие в функции is_success."""
def is_success(code):
    return 200 < code < 300


def main():
    checks = [(199, False), (200, True), (299, True), (300, False)]
    success = True
    for code, expected in checks:
        got = is_success(code)
        if got == expected:
            print(f"{code}: правильно")
        else:
            print(f"{code}: ожидалось {expected}, получилось {got}")
            success = False
    print("Все 4 проверки пройдены." if success else "Есть ошибки. Смотри строки выше.")
    return 0 if success else 1


if __name__ == "__main__":
    raise SystemExit(main())
