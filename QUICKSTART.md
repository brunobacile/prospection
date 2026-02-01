# Guide de démarrage rapide

## Installation en 5 minutes

### 1. Démarrer PostgreSQL et Redis avec Docker

```bash
docker-compose up -d
```

Cela démarre :
- PostgreSQL sur le port 5432
- Redis sur le port 6379

### 2. Configurer l'environnement

```bash
cp .env.example .env
```

Modifiez `.env` avec vos paramètres SMTP :

```env
DATABASE_URL="postgresql://prospection:prospection_password@localhost:5432/prospection?schema=public"

# Configuration SMTP (exemple Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=votre-email@gmail.com
SMTP_PASS=votre-mot-de-passe-application

# Limites
DAILY_EMAIL_LIMIT=1000
HOURLY_EMAIL_LIMIT=50

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Votre entreprise
FROM_EMAIL=contact@votreentreprise.com
FROM_NAME="Votre Entreprise"
COMPANY_NAME="Votre Entreprise"
```

### 3. Installer les dépendances

```bash
npm install
```

### 4. Initialiser la base de données

```bash
npm run db:push
```

### 5. Démarrer le serveur

```bash
npm run dev
```

Le serveur est maintenant accessible sur http://localhost:3000

## Premier test

### 1. Vérifier que tout fonctionne

```bash
curl http://localhost:3000/health
```

### 2. Vérifier la connexion SMTP

```bash
curl http://localhost:3000/api/stats/smtp/verify
```

### 3. Créer un prospect de test

```bash
curl -X POST http://localhost:3000/api/prospects \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "firstName": "Test",
    "lastName": "User",
    "company": "Test Corp",
    "jobTitle": "CEO",
    "location": "Paris, France",
    "companySize": "SMALL",
    "sector": "Technology"
  }'
```

### 4. Créer une campagne

```bash
curl -X POST http://localhost:3000/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ma première campagne",
    "subject": "Bonjour {{firstName}} !",
    "bodyHtml": "<p>Bonjour {{firstName}},</p><p>Ceci est un test.</p>",
    "bodyText": "Bonjour {{firstName}}, Ceci est un test.",
    "dailyLimit": 100
  }'
```

Notez l'ID de la campagne retourné (par exemple : "abc123...").

### 5. Ajouter des prospects à la campagne

Remplacez `{campaign_id}` par l'ID de votre campagne :

```bash
curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/prospects
```

### 6. Lancer la campagne

```bash
curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/start
```

### 7. Vérifier les stats

```bash
curl http://localhost:3000/api/campaigns/{campaign_id}/stats
```

## Configuration SMTP Gmail

Pour utiliser Gmail :

1. Allez sur https://myaccount.google.com/security
2. Activez la validation en deux étapes
3. Générez un "Mot de passe d'application"
4. Utilisez ce mot de passe dans `.env` :

```env
SMTP_USER=votre-email@gmail.com
SMTP_PASS=votre-mot-de-passe-application-16-caracteres
```

## Import en masse de prospects

Créez un fichier `prospects.json` :

```json
{
  "prospects": [
    {
      "email": "contact1@company.com",
      "firstName": "Alice",
      "lastName": "Smith",
      "company": "Company A",
      "jobTitle": "CEO",
      "location": "Paris, France",
      "companySize": "MEDIUM",
      "sector": "Technology"
    },
    {
      "email": "contact2@company.com",
      "firstName": "Bob",
      "lastName": "Jones",
      "company": "Company B",
      "jobTitle": "CTO",
      "location": "Lyon, France",
      "companySize": "LARGE",
      "sector": "SaaS"
    }
  ]
}
```

Importez-les :

```bash
curl -X POST http://localhost:3000/api/prospects/bulk \
  -H "Content-Type: application/json" \
  -d @prospects.json
```

## Ciblage avancé

Lors de la création d'une campagne, vous pouvez spécifier des critères de ciblage :

```json
{
  "name": "Campagne ciblée",
  "subject": "...",
  "bodyHtml": "...",
  "targetCriteria": {
    "jobTitles": ["CEO", "CTO", "VP Engineering"],
    "locations": ["Paris, France", "Lyon, France"],
    "companySizes": ["MEDIUM", "LARGE", "ENTERPRISE"],
    "sectors": ["Technology", "SaaS", "FinTech"]
  }
}
```

Les prospects correspondant à ces critères seront automatiquement ajoutés à la campagne.

## Monitoring

### Voir toutes les statistiques

```bash
curl http://localhost:3000/api/stats/overview
```

### Stats par campagne

```bash
curl http://localhost:3000/api/campaigns/{campaign_id}/stats
```

### Lister toutes les campagnes

```bash
curl http://localhost:3000/api/campaigns
```

### Lister tous les prospects

```bash
curl http://localhost:3000/api/prospects
```

## Gestion des campagnes

### Mettre en pause

```bash
curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/pause
```

### Reprendre (redémarre une campagne en pause)

```bash
curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/start
```

### Marquer comme terminée

```bash
curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/complete
```

## Troubleshooting

### Les emails ne partent pas

1. Vérifiez la connexion SMTP :
   ```bash
   curl http://localhost:3000/api/stats/smtp/verify
   ```

2. Vérifiez les logs du serveur

3. Vérifiez que Redis fonctionne :
   ```bash
   docker-compose ps
   ```

### La campagne ne se lance pas

1. Vérifiez qu'elle a des prospects :
   ```bash
   curl http://localhost:3000/api/campaigns/{campaign_id}/stats
   ```

2. Ajoutez des prospects si nécessaire :
   ```bash
   curl -X POST http://localhost:3000/api/campaigns/{campaign_id}/prospects
   ```

### Réinitialiser la base de données

```bash
npm run db:push -- --force-reset
```

⚠️ Attention : cela supprime toutes les données !

## Prochaines étapes

- Consultez le [README.md](README.md) pour la documentation complète
- Regardez les exemples dans le dossier `examples/`
- Configurez vos propres templates d'emails
- Importez vos listes de prospects
- Ajustez les limites d'envoi selon vos besoins
