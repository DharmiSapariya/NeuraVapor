# Setup
Use the release instructions in README.md. Source checkouts require Node 24 or newer and make build. The front end loads from Flask with same-origin API requests. Run make setup and make sim. The optional Linux service template runs the simulator locally and has not been tested on a Pi. The Python process reads exported environment variables. An optional MD_TOKEN replaces the simulation default.

To create a new distribution from a clean Git checkout, build the web app and run python3 tools/release.py. The source and compiled web files are packaged together. Python dependencies are installed separately on first launch.
