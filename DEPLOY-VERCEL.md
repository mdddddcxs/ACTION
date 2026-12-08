# Déployer ACTION sur Vercel

Je ne peux pas publier à votre place : aucun compte ni jeton Vercel n'est disponible dans
l'environnement où le projet a été construit. Voici le chemin exact, avec les adaptations déjà
faites dans le code pour que le site fonctionne réellement sur Vercel.

## Ce qui a été adapté pour Vercel

| Point | Sur Vercel | Adaptation |
| --- | --- | --- |
| Base de données | Pas de PostgreSQL local | Utiliser une base hébergée (Neon ou Supabase) via `DATABASE_URL` |
| Disque | Lecture seule (sauf `/tmp` éphémère) | Les fichiers envoyés depuis l'admin (PDF, couvertures, aperçus) sont stockés **en base de données** |
| Guides livrés avec le projet | Dossier `private/pdfs` non embarqué par défaut | `outputFileTracingIncludes` dans `next.config.ts` inclut `private/pdfs/**` dans la fonction de téléchargement |
| Taille des envois | Corps de requête limité à ~4,5 Mo | Limite fixée à **4 Mo** par fichier dans l'admin |

## 1. Créer la base de données hébergée

1. Créez un projet sur [Neon](https://neon.tech) (ou Supabase → « Database »).
2. Copiez la chaîne de connexion PostgreSQL, par exemple :
   `postgresql://user:password@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`

## 2. Créer les tables et le catalogue

Depuis le dossier du projet, avec la chaîne de connexion de la base hébergée :

```bash
export DATABASE_URL="postgresql://…"          # votre URL hébergée
npx drizzle-kit push --config=drizzle.config.json
```

Puis le catalogue (5 guides, catégories, code promo `BIENVENUE10`, compte administrateur) :

```bash
ADMIN_EMAIL="votre@email.com" ADMIN_PASSWORD="un-mot-de-passe-solide" npx tsx src/db/seed.ts
```

> Le seed enregistre les PDF livrés avec le projet (`private/pdfs/<slug>.pdf`) et leurs nombres
> de pages. Ces fichiers seront embarqués dans la fonction de téléchargement sur Vercel.

## 3. Déployer

### Option A — depuis GitHub (recommandé)

1. Poussez le projet dans un dépôt GitHub.
2. Sur [vercel.com](https://vercel.com) → **Add New… → Project** → importez le dépôt.
3. Framework détecté : **Next.js**. Laissez les réglages par défaut.
4. Ajoutez les variables d'environnement (voir ci-dessous), puis **Deploy**.

### Option B — en ligne de commande

```bash
npx vercel login
npx vercel link          # crée le projet
npx vercel env add DATABASE_URL production      # répétez pour chaque variable
npx vercel --prod
```

## 4. Variables d'environnement à définir sur Vercel

Obligatoires :

| Variable | Valeur |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL hébergée (Neon/Supabase) |
| `APP_URL` | `https://votre-domaine` (ex. `https://action.vercel.app`) |
| `SESSION_SECRET` | longue chaîne aléatoire (signature de la session admin) |

Paiement (dès que vous avez le compte marchand GeniusPay) :

| Variable | Valeur |
| --- | --- |
| `GENIUSPAY_API_KEY` | `pk_sandbox_…` puis `pk_live_…` |
| `GENIUSPAY_API_SECRET` | `sk_sandbox_…` puis `sk_live_…` |
| `GENIUSPAY_WEBHOOK_SECRET` | `whsec_…` (créé avec le webhook) |
| `GENIUSPAY_BASE_URL` | `https://geniuspay.ci/api/v1/merchant` |

Livraison :

| Variable | Valeur |
| --- | --- |
| `WHATSAPP_ACCESS_TOKEN` | jeton Meta permanent |
| `WHATSAPP_PHONE_NUMBER_ID` | identifiant du numéro Business |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | identifiant du compte WhatsApp Business |
| `WHATSAPP_API_VERSION` | `v21.0` |
| `WHATSAPP_TEMPLATE_NAME` | nom du modèle approuvé |
| `WHATSAPP_TEMPLATE_LANGUAGE` | `fr` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | numéro affiché (chiffres, ex. `2250700000000`) |

Facultatif : `RESEND_API_KEY` + `EMAIL_FROM` (e-mail de secours automatique),
`NEXT_PUBLIC_META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_TEST_EVENT_CODE`.

## 5. Après le déploiement : vérifications

1. `https://votre-domaine/api/health` doit renvoyer `{"ok":true}`.
2. Connectez-vous sur `/connexion-admin` avec le compte créé au seed.
3. Admin → Produits → **Ouvrir et relire le PDF** : le guide doit s'afficher.
4. Faites une commande de test, confirmez-la dans l'admin, puis téléchargez le PDF depuis
   la page de confirmation.
5. Dans GeniusPay, créez le webhook pointant vers
   `https://votre-domaine/api/webhooks/geniuspay` (événements `payment.success`, `payment.failed`,
   `payment.cancelled`, `payment.expired`, `payment.refunded`).
6. Faites approuver le modèle WhatsApp par Meta avant d'activer l'envoi automatique.

## Limites connues sur Vercel

- **4 Mo maximum par fichier** envoyé depuis l'admin (limite des fonctions Vercel). Les cinq
  guides actuels passent. Pour des PDF plus lourds, hébergez-les sur Vercel Blob ou Supabase
  Storage et indiquez l'URL : le code accepte aussi un `pdf_path` commençant par `https://`.
- **Sessions admin** : cookie `SameSite=None; Secure` dès que le site est en HTTPS, ce qui
  fonctionne aussi dans une fenêtre intégrée.
- **Sauvegardes** : activez les sauvegardes automatiques de Neon/Supabase ; les PDF envoyés en
  base en font partie.
- **Région** : `cdg1` (Paris) dans `vercel.json`, adaptée à l'Afrique de l'Ouest.

## Si vous voulez que je déploie moi-même

Ajoutez un secret `VERCEL_TOKEN` (Vercel → Account Settings → Tokens) dans les variables
d'environnement de ce bac à sable, puis demandez-moi de relancer : je pourrai alors créer le
projet et publier la production depuis ici.
