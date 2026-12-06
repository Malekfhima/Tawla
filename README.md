# Tawla — Commande à table par QR code

Application Next.js 16 (App Router) + Supabase pour la commande à table par QR code.
L'application de production occupe la racine du dépôt ; les maquettes HTML sont archivées dans `docs/design/`.

## 1. Arborescence

```
├── app/
│   ├── layout.tsx, globals.css, page.tsx
│   ├── t/[token]/page.tsx                 # écran client (sans compte)
│   ├── api/orders/route.ts                # POST commande (Zod -> RPC create_order)
│   ├── api/orders/[id]/status/route.ts   # GET statut public, rate limité
│   ├── api/service-requests/route.ts      # POST appel serveur / addition / eau
│   ├── staff/
│   │   ├── login/{page.tsx,actions.ts}    # connexion / déconnexion
│   │   ├── page.tsx                       # aiguillage selon le rôle
│   │   ├── cuisine/page.tsx               # espace cuisine (commandes)
│   │   ├── serveur/page.tsx               # espace serveur (appels + à servir)
│   │   ├── access-denied/page.tsx
│   │   └── actions.ts                     # statuts, fetch temps réel
│   ├── admin/
│   │   ├── layout.tsx                     # garde admin + navigation
│   │   ├── page.tsx                       # statistiques du jour
│   │   ├── menu/page.tsx                  # CRUD catégories / plats
│   │   ├── tables/page.tsx                # création + rotation des jetons
│   │   ├── tables/[id]/qr/route.ts        # PNG du QR (auth admin)
│   │   ├── qr/page.tsx                    # planche A6 imprimable
│   │   ├── personnel/page.tsx             # comptes cuisine / serveur
│   │   └── actions.ts                     # Server Actions admin
├── components/
│   ├── client/{ClientMenu,OrderRating,ServiceRequestButtons}.tsx
│   ├── staff/{KitchenBoard,ServiceBoard,ServiceRequestsPanel,StaffHeader}.tsx
│   └── admin/{ActionForm,PrintButton}.tsx
├── lib/
│   ├── supabase/{client,server,middleware,service}.ts   # service.ts = clé secrète, serveur seulement
│   ├── auth/{roles,session,permissions}.ts
│   ├── validators/{order,service-request,menu,auth,staff}.ts
│   ├── services/{menu,orders,service-requests,admin-menu,tables,stats,upload,restaurant,staff,admin-guard}.ts
│   ├── orders/{transitions,group}.ts
│   ├── errors/{catalog,app-error,map-supabase}.ts
│   ├── hooks/{useRealtimeOrders,useRealtimeServiceRequests}.ts
│   ├── http.ts, env.ts, rate-limit.ts, logger.ts, dates.ts, qr.ts, action-result.ts
├── types/{database,app}.ts
├── tests/{auth,validators,orders,services}/
├── supabase/migrations/*.sql              # ajouts seulement, aucun DROP de l'existant
├── proxy.ts                               # remplaçant de middleware.ts dans Next 16
├── next.config.ts                         # en-têtes de sécurité / CSP
├── .env.example
└── docs/design/                           # maquettes HTML de référence (non exécutées)
```

## 2. Installation et lancement

Prérequis : Node.js ≥ 20 (testé sur Node 26), npm, un projet Supabase.

```bash
npm install
cp .env.example .env.local
# renseigner les 3 variables publiques dans .env.local
npm run dev
```

Application sur `http://localhost:3000`.

Vérifications :

```bash
npm run lint      # tsc --noEmit (strict)
npm test          # Vitest
npm run build     # build de production
npm start
```

### Appliquer les migrations SQL (ajouts uniquement)

Six fichiers sont fournis, dans cet ordre.

1. `20261205000000_baseline_schema.sql` : crée les 8 tables, contraintes, index, RLS, les fonctions `create_order` / `order_status` / `get_table_by_token` / `is_staff` / `is_admin`, le trigger de transitions, la publication Realtime `orders` et une ligne `restaurants` par défaut. **Idempotent** : ne supprime aucune table existante.
2. `20261205000100_order_status_timestamps.sql` : ajoute le trigger qui remplit `ready_at` / `served_at` (colonnes déjà présentes dans le schéma de base), nécessaires au temps moyen de préparation.
3. `20261205000200_menu_images_storage.sql` : crée le bucket public `menu-images` (2 Mo, JPEG/PNG/WebP) et ses politiques admin via `public.is_admin()`.
4. `20261205000300_order_ratings.sql` : table `order_ratings` (note 1–5 + commentaire ≤ 300, une par commande), RPC publique `submit_order_rating` limitée aux commandes `served`, lecture réservée au personnel.
5. `20261206000000_order_items_ready.sql` : colonne `order_items.ready`, mise à jour réservée au personnel, et RPC publique `order_tracking` (statut + état de chaque plat) pour le suivi client.
6. `20261207000000_service_requests.sql` : table `service_requests` (appel serveur / addition / eau), RLS personnel en lecture seule, RPC publique `request_service` (jeton, anti-doublon par type, 5 demandes / 10 min / table) et RPC personnel `handle_service_request` (marque traitée + `handled_by`), Realtime sur la table.

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote
```

> CLI Supabase v3 cible le stack local par défaut : `--remote` est obligatoire pour le projet lié.

Alternative sans CLI : exécuter les six fichiers dans le **SQL Editor** du dashboard Supabase (dans l'ordre).

### Créer un compte personnel

Depuis l'application : `/admin/personnel` → « Nouveau compte » (email, mot de passe provisoire, espace). Le compte Auth et sa ligne `staff` sont créés ensemble ; la personne se connecte ensuite sur `/staff/login` et arrive directement dans son espace. L'admin peut changer le rôle ou supprimer un compte ; les garde-fous empêchent d'effacer son propre compte et de retirer le dernier administrateur.

Cette page a besoin de la clé secrète serveur dans les variables d'environnement (voir §3) : la clé publishable ne peut pas créer d'utilisateur Auth.

Création manuelle (si la clé serveur n'est pas configurée) :

1. Dashboard Supabase → Authentication → Users → Add user (email + mot de passe).
2. Récupérer l'UUID du compte et l'insérer dans `staff` :

```sql
insert into public.staff (user_id, role)
values ('<uuid-du-compte>', 'admin');   -- admin | kitchen | waiter
```

Le rôle est toujours lu dans `staff` côté serveur ; les métadonnées du JWT ne sont jamais utilisées pour l'autorisation.

### Régénérer les types de la base

```bash
npx supabase link --project-ref <project-ref>   # une seule fois
npm run db:types
```

`types/database.ts` est généré depuis le schéma distant réel (tables, relations et signatures RPC). Le script utilise `--remote`, donc le projet doit être lié (`supabase/.temp/project-ref`).

## 3. Variables d'environnement

| Variable | Portée | Rôle |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | navigateur + serveur | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | navigateur + serveur | clé publishable (ou anon) ; RLS s'applique toujours |
| `SITE_URL` | **serveur uniquement** | origine publique utilisée pour construire `SITE_URL + /t/<token>` ; volontairement sans préfixe `NEXT_PUBLIC_` pour ne pas l'exposer au navigateur |
| `SUPABASE_SECRET_KEY` | **serveur uniquement** | clé secrète Supabase (`sb_secret_…` ou ancienne `service_role`), utilisée **uniquement** par `/admin/personnel` pour créer/supprimer des comptes Auth. Sans elle, la page affiche un avertissement et le reste de l'application fonctionne normalement |
| `SUPABASE_ACCESS_TOKEN` | CI uniquement (optionnel) | génération de types sans login interactif |

La clé secrète contourne les RLS : elle n'est lue que dans `lib/supabase/service.ts`, jamais exposée au navigateur (pas de préfixe `NEXT_PUBLIC_`), et le module n'est importé que par des Server Actions protégées par `requireAdminClient`. Toutes les autres requêtes passent par la session utilisateur et les RLS. `.env.local` et `.env` sont ignorés par Git ; `.env.example` est versionné.

## 4. Comportements clés

### Client sans compte

- `getMenuByToken` résout le jeton, charge catégories et plats **disponibles** triés par `position`, avec les noms dans la langue demandée (`fr` / `ar` / `en`).
- `POST /api/orders` valide strictement : jeton, prénom 1–40 (nettoyé), 1–30 lignes, quantité 1–20, note ≤ 200, et **rejette toute clé inconnue** (donc tout prix envoyé par le navigateur).
- La RPC `create_order` valide le jeton, recalcule les prix, vérifie la disponibilité et applique la limite de 10 commandes/minute/table.
- Erreurs SQL traduites : `invalid_table` → 404, `rate_limited` → 429, `item_unavailable` → 409, autres validations → 400, inconnu → 500. Chaque réponse contient `code`, `message` (langue de `Accept-Language`) et `messages` (fr/ar/en).
- `GET /api/orders/[id]/status` appelle `order_tracking`, valide l'UUID, limite à 60 requêtes/minute/IP, et renvoie le statut avec chaque plat et son état `ready`.
- `POST /api/orders/[id]/rating` accepte `{ rating: 1–5, comment?: ≤ 300 }` uniquement quand la commande est `served`, une seule fois. La RPC `submit_order_rating` vérifie le statut et l'unicité ; la table n'est jamais accessible en écriture directe. Limite : 10 tentatives/minute/IP.
- `POST /api/service-requests` accepte uniquement `{ token, type: waiter | bill | water | other }` (aucun `table_id`, statut ni horodatage). La RPC `request_service` valide le jeton, renvoie la demande déjà ouverte du même type (idempotent, pas de doublon) et applique 5 demandes / 10 minutes / table. Limite HTTP : 10 tentatives/minute/IP.
- Trois boutons client (« Appeler le serveur », « Demander l'addition », « Besoin d'eau ») avec état « Demande envoyée » ; les messages d'erreur suivent la langue du menu (fr/ar/en).

Exemple de réponse d'erreur :

```json
{
  "error": {
    "code": "ITEM_UNAVAILABLE",
    "message": "Un plat de votre commande n'est plus disponible…",
    "messages": { "fr": "…", "ar": "…", "en": "…" }
  }
}
```

### Personnel

- **Deux espaces séparés** : `/staff/cuisine` (commandes, plats prêts) et `/staff/serveur` (appels des tables, plats à porter, rappel de ce qui est en cuisine). `/staff` redirige chacun vers son espace ; l'admin peut ouvrir les deux.
- **Permissions par rôle** (`lib/auth/permissions.ts`) : la cuisine peut `new → preparing → ready` et cocher les plats ; le serveur peut `ready → served` et annuler ; l'admin peut tout. Un rôle hors de son périmètre est refusé côté proxy (page) **et** côté Server Action (403 `FORBIDDEN`), même avec une requête forgée.
- Auth Supabase email/mot de passe. `proxy.ts` rafraîchit la session et protège `/staff` et `/admin` ; le rôle est vérifié dans `staff` à chaque requête protégée.
- Transitions autorisées : `new → preparing → ready → served`, annulation possible depuis `new`, `preparing` ou `ready` ; aucune transition depuis `served`/`cancelled`.
- `useRealtimeOrders` : chargement initial via Server Action, abonnement Realtime `INSERT`/`UPDATE`, refetch ciblé (numéro de table + lignes), déduplication par id, reconnexion exponentielle (max 30 s), reprise sur `online`, nettoyage complet au démontage.
- Les commandes actives sont groupées par table avec temps d'attente ; chaque plat peut être marqué prêt individuellement, et l'état se propage au suivi client.
- Panneau « Demandes des tables » : liste temps réel (`service_requests` en Realtime), bouton « Traitée » (RPC `handle_service_request`, `handled_by` = compte connecté), compteur visuel. L'alerte sonore nécessite d'activer le son une fois (politique des navigateurs) ; aucun fichier audio n'est nécessaire (Web Audio).

### Administrateur

- CRUD catégories/plats, disponibilité, réordonnancement, upload image (type réel vérifié par magic bytes, 2 Mo max), bucket public `menu-images`.
- Tables : création et régénération de jeton (32 caractères base64url, 192 bits) ; l'ancien QR devient immédiatement invalide.
- QR : PNG généré à la volée (`qrcode`), planche A6 imprimable.
- Stats du jour : ventes hors annulations, top 5 plats, temps moyen `created_at → ready_at`.

## 5. Sécurité

- Aucun `any` dans le code applicatif ; types Supabase utilisés partout.
- Gardes serveur explicites dans **chaque** Server Action admin (`requireAdminClient`) et staff (`requireStaffSession`), en plus du proxy et des RLS.
- Erreurs centralisées : `AppError` + catalogue fr/ar/en ; les messages internes (SQL, stack) ne sortent jamais, ils sont journalisés en JSON (`logServerError`).
- En-têtes dans `next.config.ts` : CSP (scripts Next + Supabase REST/Realtime, images Supabase), `X-Frame-Options: DENY`, `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, HSTS.
- Les lectures de `orders` passent uniquement par un client lié à la session personnel, ou par la RPC `order_tracking` pour le suivi public. Le menu public ne lit que `tables`, `restaurants`, `categories`, `menu_items`.
- `order_ratings` n'a aucune politique publique : l'écriture passe par `submit_order_rating`, la lecture est réservée au personnel (`is_staff()`), et `anon` n'a aucun privilège sur la table.
- Rate limit applicatif en mémoire pour le polling ; la limite de commande faisant autorité est celle de la fonction SQL (partagée entre instances).

## 6. Tests

```bash
npm test
```

Résultat actuel : **89 tests, 9 fichiers, tous verts**, et `tsc --noEmit` sans erreur.

- `tests/validators/order.test.ts` : prénom nettoyé/limité, jeton, 30 lignes max, quantités 0/21/1,5, note 201, rejet des prix, panier vide.
- `tests/validators/rating.test.ts` : notes 1–5, rejet de 0/6/4,5/"5", commentaire nettoyé, vide ou > 300, clés inconnues.
- `tests/orders/transitions.test.ts` : les 25 paires de statuts, annulation impossible après `served`, résurrection impossible.
- `tests/services/create-order-errors.test.ts` : chaque erreur `create_order` (jeton, nom, items, quantité, indisponibilité, débit) mappée vers le bon code HTTP et les 3 langues ; aucune fuite du message SQL ; vérification que seuls `menu_item_id` + `quantity` partent vers Postgres.
- `tests/services/rating.test.ts` : mapping `order_not_found` / `order_not_served` / `already_rated` / `invalid_rating` / `invalid_comment`, arguments RPC exacts.
- `tests/validators/service-request.test.ts` : types autorisés, jeton, rejet de `table_id` / `status` et de toute clé inconnue, identifiant de demande.
- `tests/auth/permissions.test.ts` : espace attribué à chaque rôle, confinement des chemins (un serveur n'ouvre pas `/admin`), transitions autorisées par rôle, plats prêts et appels réservés au bon côté.
- `tests/validators/staff.test.ts` : email normalisé, mot de passe ≥ 8, rôle connu, UUID obligatoire pour modifier ou supprimer.
- `tests/services/service-requests.test.ts` : mapping `invalid_table` / `invalid_service_type` / `service_rate_limited` (429 + `Retry-After`), lecture des demandes ouvertes avec numéro de table, rejet des types inconnus, mapping `not_staff` / `service_request_not_found`, arguments RPC exacts (jeton + type seulement).

## 7. Vérifier que les RLS ne sont pas contournées

1. **Anonyme** — avec la clé publishable uniquement :

```bash
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/orders?select=*" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" \
  -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
```

Attendu : **401/403 `permission denied`** (les privilèges de table sont révoqués pour `anon`), et jamais de ligne. Si des commandes sortent, la politique ou les grants sont trop permissifs.

De même, les jetons de table ne doivent pas être listables :

```bash
curl -s "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/tables?select=*" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" \
  -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
```

Attendu : **401/403 `permission denied`**, jamais de liste de jetons. Le menu public résout une seule table via la RPC `get_table_by_token`, jamais par un `SELECT` public sur `tables`.

2. **Anonyme, écriture directe** :

```bash
curl -s -X POST "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/orders" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" \
  -H "Authorization: Bearer $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"table_id":"00000000-0000-0000-0000-000000000000","person_name":"x","total":0}'
```

Attendu : refus (401/403 ou policy violation).

3. **Menu public** : `curl "$URL/rest/v1/menu_items?select=id,name_fr"` avec la clé publishable doit renvoyer les plats, mais `/rest/v1/staff` doit renvoyer `[]`.

4. Vérifier que le compte personnel peut lire `staff` pour son propre `user_id` (nécessaire à la vérification de rôle) : politique `select` sur `staff` autorisant `auth.uid() = user_id`.

## 8. Scénarios de test manuels

### Client

1. Ouvrir `/t/<token>` valide → menu, table et restaurant corrects.
2. Basculer FR → AR (RTL) → EN ; les noms changent, le sens de lecture aussi.
3. Commande à deux prénoms sur la même table → deux commandes distinctes, même numéro de table.
4. Envoyer sans prénom / prénom de 41 caractères → message localisé, aucune commande.
5. Jeton modifié/inexistant → écran « QR code non reconnu », aucun accès aux données.
6. Envoyer 11 commandes en moins d'une minute depuis la même table → la 11e reçoit 429 avec message clair.
7. Marquer un plat indisponible côté admin puis commander → 409 `ITEM_UNAVAILABLE`.
8. Ajouter un champ `total` ou `unit_price` au JSON → 400 `INVALID_INPUT`, aucun prix accepté.
9. Après envoi, le suivi se met à jour toutes les 5 s ; après « servie », le polling s'arrête.
10. Une fois « servie », saisir 1–5 étoiles et un commentaire → remerciement ; soumettre à nouveau → « déjà évaluée » ; avant « servie », l'API refuse (409).
11. Couper le réseau pendant le suivi → message de reprise, aucune commande dupliquée.
12. Appuyer sur « Appeler le serveur » → bouton passe à « Demande envoyée » ; réappuyer ne crée pas de doublon.
13. Demander l'addition puis l'eau → deux demandes distinctes côté personnel ; la 6e demande en 10 minutes → 429 avec message clair.

### Cuisine / service

1. Se connecter avec `kitchen` → `/staff/cuisine` ; avec `waiter` → `/staff/serveur` ; avec `admin` → `/admin`.
2. Passer une commande client → elle apparaît sans rechargement, avec table, prénom, lignes, note et temps d'attente.
3. `Commencer` → `Prête` → `Servie` : chaque transition se reflète en temps réel côté client.
4. Annuler une commande `new`/`preparing`/`ready` → possible ; une commande `served` → bouton absent et action refusée (409).
5. Tenter `served → preparing` via une action forgée → 409.
6. Ouvrir `/staff/cuisine` et `/staff/serveur` dans deux navigateurs → les deux boards se mettent à jour.
6 bis. Se connecter en `kitchen` puis ouvrir `/staff/serveur` → `/staff/access-denied` ; en `waiter`, ouvrir `/staff/cuisine` → idem ; les mêmes actions forgées renvoient 403.
7. Couper/relancer le Wi-Fi → badge « Reconnexion… », puis retour automatique.
8. Se déconnecter → `/staff/login` ; accéder à `/staff` sans session → redirection login.
9. Compte sans ligne `staff` → `/staff/access-denied`.
10. Depuis une table, envoyer « Appeler le serveur » → le panneau « Demandes des tables » l'affiche sans rechargement dans deux navigateurs staff, avec compteur.
11. Activer le son, envoyer une nouvelle demande → bip ; sans activation, aucun son (comportement navigateur attendu).
12. Cliquer « Traitée » → la demande disparaît des deux boards ; `handled_by` contient l'UUID du compte.
13. Vérifier avec la clé publishable que `/rest/v1/service_requests` renvoie 401/403, et que `request_service` avec un faux jeton échoue (`INVALID_TABLE`).

### Admin

1. `kitchen`/`waiter` vers `/admin` → refus ; `admin` → dashboard.
2. Créer catégorie et plat dans les 3 langues → visibles côté client après actualisation.
3. Modifier nom/prix/description/image → mis à jour ; upload > 2 Mo ou PDF renommé `.jpg` → refus.
4. Masquer/mettre en rupture un plat → disparaît du menu client.
5. Réordonner catégories et plats → ordre conservé côté client.
6. Créer une table 999 → OK ; recréer 999 → message « existe déjà ».
7. Régénérer le jeton d'une table → l'ancien QR renvoie « QR non reconnu », le nouveau fonctionne.
8. Télécharger le PNG, imprimer la planche A6, scanner avec un téléphone → URL correcte.
9. Vérifier le dashboard : ventes hors annulations, top plats, temps moyen (après migration timestamps).
10. Appeler `/admin/tables/<id>/qr` sans session → 401/redirection ; avec un rôle non admin → 403.

### Abus

1. `POST /api/orders` avec un jeton d'une autre table et des UUID de plats d'un autre restaurant → refusé par `create_order`.
2. Injecter du HTML/JS dans le prénom ou la note → affiché comme texte (React échappe), longueurs contrôlées.
3. Forger un `orderId` arbitraire sur `/api/orders/[id]/status` → 404, pas de fuite.
4. Tenter d'évaluer une commande non servie, ou deux fois → 409 ; lire `order_ratings` avec la clé publishable → 401.
5. Dépasser 60 requêtes/minute sur le suivi → 429 + `Retry-After`.
5. Tenter d'écrire dans `menu_items` avec la clé publishable → RLS refuse.
6. Vérifier les en-têtes (CSP, `X-Frame-Options`, `Referrer-Policy`) avec `curl -I`.

## 9. Hypothèses et écarts assumés

1. **Next.js 16** : `middleware.ts` a été renommé `proxy.ts` ; le fichier est à la racine du dépôt et fait le rafraîchissement de session + le contrôle de rôle.
2. **Types Supabase** : le fichier fourni initialement (`supa`, référence invalide) a été remplacé par de vrais types générés depuis le schéma distant via `npm run db:types` ; le script utilise le projet lié.
3. **Statistiques** : le schéma de base contient `ready_at`/`served_at`, et la migration `order_status_timestamps` installe le trigger qui les remplit. Sans ce trigger, le temps moyen restera vide ; aucune table ni politique existante n'est modifiée.
4. **Mono-restaurant** : `staff` ne porte pas de `restaurant_id`, l'application utilise la première ligne `restaurants`. Le multi-tenant demanderait une colonne dédiée.
5. **Descriptions** : le schéma ne contient que `description_fr` ; elle est affichée dans les 3 langues.
6. **Masquage et rupture** : une seule colonne `available` existe ; `false` couvre les deux cas.
7. **Statuts** : `orders.status` est typé `string` dans les types générés, puis validé par une union applicative (`OrderStatus`) et Zod. Si la base utilise un enum Postgres, remplacez le champ par le type d'enum généré.
8. **Rate limit applicatif** : en mémoire, donc par instance. La limite de commandes fait autorité en base.
9. **Nom des lignes** : `order_items.name` est le snapshot écrit par `create_order` ; la langue de ce snapshot dépend de la fonction SQL existante.
10. Le script `db:types` utilise `--remote` et le projet lié ; `--project-id` est déprécié par Supabase CLI v3.

## 10. Améliorations production

- **Sauvegardes** : activer les backups quotidiens + PITR (plan payant), tester une restauration, sauvegarder aussi le bucket `menu-images`.
- **Surveillance** : Sentry (serveur + client), alertes sur taux d'erreur 5xx, logs Supabase, uptime check sur `/api/orders` et `/staff/login`, alerte sur pics 429.
- **Rate limiting partagé** : Upstash Redis ou Postgres pour le polling et les routes publiques (le compteur mémoire ne couvre pas plusieurs instances).
- **Plan payant Supabase** : Realtime (connexions et messages), stockage images, bande passante, limites de connexions ; prévoir le passage avant les heures de pointe.
- **Images** : supprimer l'ancienne image lors d'un remplacement, lancer un job de nettoyage des fichiers orphelins, servir des variantes optimisées.
- **Données** : index sur `orders(created_at)`, `orders(status)`, `order_items(order_id)`, `tables(token)` (le token doit être indexé unique), purge/archivage des commandes anciennes.
- **Observabilité métier** : historisation des changements de statut (table d'audit), métriques temps de service, export comptable quotidien.
- **Sécurité** : rotation des clés, CSP avec nonce (supprimer `'unsafe-inline'`), WAF/CDN, test de charge, revue RLS régulière, séparation projets staging/production.
- **Produit** : PWA/offline du panier, descriptions AR/EN, suppléments et niveaux d'épice (absents du schéma actuel), multi-restaurants, notifications push, page serveur dédiée.
- **Qualité** : tests d'intégration Supabase (RLS + RPC) dans la CI, Playwright sur le parcours client, migrations versionnées et revue de code obligatoire.
