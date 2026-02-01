# Email Prospection Automation

Système automatisé d'envoi d'emails de prospection avec ciblage avancé et gestion de campagnes.

## Fonctionnalités

### Gestion des Prospects
- ✉️ Import en masse de prospects (CSV, API)
- 🎯 Ciblage avancé par :
  - Poste occupé (job title)
  - Zone géographique
  - Taille d'entreprise (PME, ETI, Grande entreprise)
  - Secteur d'activité
- 📊 Statuts des prospects (actif, inactif, bounced, complained)
- 🚫 Gestion des désinscriptions automatique

### Campagnes Email
- 📧 Création de campagnes avec templates HTML/texte
- 🔄 Personnalisation automatique (prénom, nom, entreprise, etc.)
- ⏰ Planification avec dates de début/fin
- 🎛️ Limites configurables par campagne
- 📈 Statistiques en temps réel (envois, ouvertures, clics)

### Envoi Intelligent
- 🚦 **Limite quotidienne : 300-1000 emails/jour (configurable)**
- ⏱️ Limite horaire pour éviter le spam
- 📬 File d'attente avec Bull + Redis
- 🔁 Retry automatique en cas d'échec
- 📊 Suivi complet des envois

### API REST
- 🔌 API complète pour gérer prospects et campagnes
- 📊 Endpoints de statistiques
- 🏥 Health check et monitoring

## Installation

### Prérequis

- Node.js 18+
- PostgreSQL 14+
- Redis 6+

### Configuration

1. Cloner le projet et installer les dépendances :

```bash
npm install
```

2. Créer le fichier `.env` à partir de `.env.example` :

```bash
cp .env.example .env
```

3. Configurer les variables d'environnement dans `.env` :

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/prospection"

# SMTP (exemple avec Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Limites d'envoi
DAILY_EMAIL_LIMIT=1000
HOURLY_EMAIL_LIMIT=50

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
```

4. Initialiser la base de données :

```bash
npm run db:push
```

## Utilisation

### Démarrer le serveur

```bash
# Développement (avec hot-reload)
npm run dev

# Production
npm run build
npm start
```

Le serveur démarre sur `http://localhost:3000`

### Exemples d'utilisation de l'API

#### 1. Créer des prospects

```bash
# Créer un prospect
curl -X POST http://localhost:3000/api/prospects \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@company.com",
    "firstName": "John",
    "lastName": "Doe",
    "company": "Tech Corp",
    "jobTitle": "CTO",
    "location": "Paris, France",
    "companySize": "MEDIUM",
    "sector": "Technology"
  }'

# Import en masse
curl -X POST http://localhost:3000/api/prospects/bulk \
  -H "Content-Type: application/json" \
  -d '{
    "prospects": [
      {
        "email": "contact1@company.com",
        "firstName": "Alice",
        "jobTitle": "CEO",
        "location": "Lyon, France"
      },
      {
        "email": "contact2@company.com",
        "firstName": "Bob",
        "jobTitle": "CMO",
        "location": "Marseille, France"
      }
    ]
  }'
```

#### 2. Créer une campagne

```bash
curl -X POST http://localhost:3000/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Campagne Q1 2026 - CTOs Tech",
    "subject": "Boostez votre infrastructure avec {{companyName}}",
    "bodyHtml": "<p>Bonjour {{firstName}},</p><p>Je vois que vous êtes {{jobTitle}} chez {{company}}...</p>",
    "bodyText": "Bonjour {{firstName}}, Je vois que vous êtes {{jobTitle}} chez {{company}}...",
    "targetCriteria": {
      "jobTitles": ["CTO", "CIO", "VP Engineering"],
      "locations": ["Paris, France", "Lyon, France"],
      "companySizes": ["MEDIUM", "LARGE"],
      "sectors": ["Technology", "SaaS"]
    },
    "dailyLimit": 500
  }'
```

#### 3. Ajouter des prospects à une campagne

```bash
# Utilise les critères de ciblage de la campagne
curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/prospects
```

#### 4. Lancer une campagne

```bash
curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/start
```

#### 5. Consulter les statistiques

```bash
# Stats globales
curl http://localhost:3000/api/stats/overview

# Stats d'une campagne
curl http://localhost:3000/api/campaigns/{campaign_id}/stats
```

### Variables de personnalisation

Les emails peuvent utiliser ces variables pour la personnalisation :

- `{{firstName}}` - Prénom du prospect
- `{{lastName}}` - Nom du prospect
- `{{email}}` - Email du prospect
- `{{company}}` - Entreprise du prospect
- `{{jobTitle}}` - Poste du prospect
- `{{location}}` - Localisation du prospect
- `{{companyName}}` - Nom de votre entreprise

## Architecture

```
src/
├── config/           # Configuration (env, constants)
├── db/               # Database client (Prisma)
├── services/         # Business logic
│   ├── campaign.service.ts    # Gestion des campagnes
│   ├── prospect.service.ts    # Gestion des prospects
│   ├── email.service.ts       # Envoi d'emails
│   ├── queue.service.ts       # File d'attente (Bull)
│   └── scheduler.service.ts   # Planification (Cron)
├── routes/           # API endpoints
│   ├── campaigns.routes.ts
│   ├── prospects.routes.ts
│   └── stats.routes.ts
└── index.ts          # Entry point
```

## Sécurité et Conformité

### Limites d'envoi

Le système intègre plusieurs niveaux de protection :

- **Limite quotidienne** : 300-1000 emails/jour (configurable)
- **Limite horaire** : 50 emails/heure par défaut
- **Concurrence** : 5 emails simultanés maximum

### Désinscription

- Endpoint `/api/prospects/unsubscribe` pour gérer les opt-outs
- Les prospects désinscrits ne reçoivent plus d'emails
- Respect automatique de la liste de désinscription

### RGPD

- Stockage sécurisé des données personnelles
- Possibilité de supprimer un prospect et toutes ses données
- Champs personnalisés pour gérer le consentement

## Base de données

### Modèles principaux

- **Prospect** : Informations sur les contacts
- **Campaign** : Campagnes d'emailing
- **CampaignProspect** : Association campagnes ↔ prospects
- **EmailLog** : Historique complet des envois

### Tailles d'entreprise

- `SMALL` : 1-50 employés
- `MEDIUM` : 51-200 employés
- `LARGE` : 201-1000 employés
- `ENTERPRISE` : 1000+ employés

## Configuration SMTP

### Gmail

1. Activer l'authentification à 2 facteurs
2. Générer un mot de passe d'application
3. Utiliser dans `.env` :

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### Autres providers

Le système fonctionne avec n'importe quel serveur SMTP :
- SendGrid
- Mailgun
- Amazon SES
- Postmark
- Serveur SMTP personnalisé

## Monitoring

### Vérifier la connexion SMTP

```bash
curl http://localhost:3000/api/stats/smtp/verify
```

### Voir les statistiques des files d'attente

```bash
curl http://localhost:3000/api/stats/overview
```

### Logs

Les logs incluent :
- Envois d'emails (succès/échecs)
- Traitement des campagnes
- Limites atteintes
- Erreurs SMTP

## Planification automatique

Le scheduler traite automatiquement les campagnes actives **toutes les 30 minutes**.

Pour chaque campagne active :
1. Vérifie les dates de début/fin
2. Récupère les prospects en attente
3. Respecte les limites (quotidienne, horaire, campagne)
4. Queue les emails pour envoi
5. Met à jour les statuts

## Scripts utiles

```bash
# Générer le client Prisma après modification du schéma
npm run db:generate

# Créer une migration
npm run db:migrate

# Interface graphique pour la DB
npm run db:studio

# Build pour production
npm run build

# Lancer en production
npm start
```

## Roadmap

- [ ] Interface web d'administration
- [ ] Templates d'emails prédéfinis
- [ ] A/B testing
- [ ] Tracking des ouvertures et clics
- [ ] Webhooks pour événements
- [ ] Export des statistiques (CSV, PDF)
- [ ] Intégration CRM (Salesforce, HubSpot)

## Support

Pour toute question ou problème, créez une issue sur le repository.

## License

MIT
