
.PHONY: install run test lint format

install:
	cd backend && python -m pip install -r requirements.txt

run:
	cd backend && python manage.py runserver 127.0.0.1:8000

test:
	cd backend && python manage.py test

lint:
	cd backend && python -m flake8 config core manage.py

format:
	cd backend && python -m black config core manage.py
