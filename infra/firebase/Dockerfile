FROM node:24-trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-21-jre-headless ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install --global firebase-tools@15
WORKDIR /workspace
COPY firebase.json firestore.rules storage.rules ./
RUN firebase setup:emulators:firestore && firebase setup:emulators:storage && firebase setup:emulators:ui
EXPOSE 9099 8090 9199 4000 4400
ENTRYPOINT ["firebase", "emulators:start", "--project", "demo-rwikistat", "--only", "auth,firestore,storage", "--import", "/state/export", "--export-on-exit", "/state/export"]
