.PHONY: install run migrate test lint format

VENV_DIR = backend/.venv

ifeq ($(OS),Windows_NT)
    VENV_PYTHON = $(VENV_DIR)/Scripts/python.exe
    CREATE_VENV = py -3 -m venv $(VENV_DIR)
else
    VENV_PYTHON = $(VENV_DIR)/bin/python
    CREATE_VENV = python3 -m venv $(VENV_DIR)
endif

install:
	$(CREATE_VENV)
	$(VENV_PYTHON) -m pip install --upgrade pip
	$(VENV_PYTHON) -m pip install -r backend/requirements.txt

run:
	$(VENV_PYTHON) backend/manage.py runserver 127.0.0.1:8000

migrate:
	$(VENV_PYTHON) backend/manage.py migrate

test:
	cd backend && ../$(VENV_PYTHON) manage.py test core

lint:
	$(VENV_PYTHON) -m flake8 backend/config backend/core backend/manage.py

format:
	$(VENV_PYTHON) -m black backend/config backend/core backend/manage.py