"""Copy the tracked React build inputs into the backend deployment checkout."""

import shutil
import subprocess
import sys
from pathlib import Path

BUILD_INPUTS = (
    "index.html",
    "package.json",
    "pnpm-lock.yaml",
    "tsconfig*.json",
    "vite.config.ts",
    "public",
    "src",
)
LEGAL_DOCUMENTS = Path("public/legal")


def tracked_files(repository, prefix=Path()):
    paths = [(prefix / pattern).as_posix() for pattern in BUILD_INPUTS]
    output = subprocess.check_output(["git", "ls-files", "-z", "--", *paths], cwd=repository)
    files = {Path(entry.decode("utf-8")).relative_to(prefix) for entry in output.split(b"\0") if entry}
    return {path for path in files if not path.is_relative_to(LEGAL_DOCUMENTS)}


def main(source, backend):
    destination = backend / "frontend"
    source_files = tracked_files(source)
    if Path("package.json") not in source_files or not (backend / "Dockerfile").is_file():
        raise SystemExit("Se requieren los checkouts completos del frontend y del backend de Render.")

    for relative in sorted(tracked_files(backend, Path("frontend")) - source_files):
        target = destination / relative
        target.unlink(missing_ok=True)
        for parent in target.parents:
            if parent == destination or any(parent.iterdir()):
                break
            parent.rmdir()

    for relative in sorted(source_files):
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / relative, target)


if __name__ == "__main__":
    main(*(Path(arg).resolve() for arg in sys.argv[1:]))
