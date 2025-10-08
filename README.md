# Chat Redis Pub/Sub

Application de chat en temps réel scalable avec Redis Pub/Sub.

## Technologies

- Node.js + Express + Socket.IO
- Redis (Pub/Sub)
- HTML/CSS/JavaScript

## Installation

1. Installer les dépendances :
```bash
npm install
```

2. Démarrer Redis :
```bash
docker run --name my-redis -p 6379:6379 -d redis/redis-stack-server:latest
```

3. Lancer le serveur :
```bash
npm start
```

4. Ouvrir dans le navigateur : http://localhost:3000

## Test avec plusieurs instances

Lancer plusieurs serveurs sur des ports différents :

**Terminal 1 :**
```bash
PORT=3000 npm start
```

**Terminal 2 :**
```bash
PORT=3001 npm start
```

**Terminal 3 :**
```bash
PORT=3002 npm start
```

**Ouvrir dans le navigateur :**
- http://localhost:3000
- http://localhost:3001  
- http://localhost:3002

Envoyer des messages depuis n'importe quel onglet. Tous les onglets reçoivent tous les messages.

## Comment ça marche

1. Chaque serveur publie les messages reçus sur Redis
2. Tous les serveurs écoutent Redis
3. Quand un message arrive de Redis, il est diffusé aux clients locaux
4. Résultat : tous les clients voient tous les messages

## Commandes utiles

**Arrêter tous les serveurs :**
```bash
pkill -f 'node server.js'
```

**Arrêter Redis :**
```bash
docker stop my-redis
```

**Redémarrer Redis :**
```bash
docker start my-redis
```

**Vérifier que Redis fonctionne :**
```bash
docker ps
```