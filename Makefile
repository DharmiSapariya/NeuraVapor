setup:
	python3 -m venv .venv
	.venv/bin/python -m pip install -r requirements.txt
build:
	cd web && npm ci && npm run build
sim:
	MD_SIMULATE=1 .venv/bin/python -m controller.app
test:
	.venv/bin/python -m pip install -r requirements-test.txt
	MD_SIMULATE=1 .venv/bin/python -m unittest discover -v
