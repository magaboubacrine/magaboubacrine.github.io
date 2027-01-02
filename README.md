# Portfolio — Mohamed Alfaki Aboubacrine Assadek

Site vitrine professionnel pour un docteur en mathématiques appliquées et ingénieur R&D, spécialisé en modélisation, probabilités et IA.

## Aperçu local

Le site est statique et ne nécessite aucune dépendance. Ouvrez `index.html` dans un navigateur ou lancez un serveur local :

```sh
python3 -m http.server 8000
```

Puis consultez <http://localhost:8000>.

## Contenu

- `index.html` — contenu et structure accessibles
- `styles.css` — identité visuelle responsive bleu nuit
- `script.js` — navigation mobile et année du pied de page
- `euler.js` — simulation d’une diffusion par Euler–Maruyama
- `markov.js` — modèles et simulations de chaînes de Markov finies
- `coupling.js` — couplage de diffusions et Langevin cinétique en champ moyen
- `constraint.js` — évolution exacte des moments gaussiens avec ou sans contrainte de moyenne
- `qsd.js` — approximation auto-interactive d’une distribution quasi stationnaire
- `assets/mohamed-alfaki.jpg` — portrait de profil
- `assets/icons/` — icônes de plateformes issues de [Simple Icons](https://simpleicons.org/), sous licence [CC0 1.0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md)

Les profils, affiliations et références de publications sont renseignés à partir des CV fournis. L’adresse email et le numéro de téléphone sont volontairement omis.

Le site est disponible en français et en anglais ; utilisez le bouton EN/FR dans l’en-tête pour changer de langue.

La section « Trois exemples à découvrir » met en avant une publication, une simulation pédagogique et les cours Python, avec des liens vers leurs ressources respectives.

La section « Python, à votre rythme » renvoie vers le [site de cours](https://magaboubacrine.github.io/cours-python/) (dépôt `cours-python`). La langue choisie est transmise à ce site via la clé `localStorage` `site-language`.

Le formulaire de contact est prêt à utiliser un Worker Cloudflare sans publier la clé Web3Forms. La clé précédente a été exposée dans le code et l’historique public : révoquez-la dans le tableau de bord Web3Forms, puis créez une nouvelle clé. La restriction Web3Forms par domaine est une option Pro selon les paramètres affichés dans le compte ; le Worker garde la nouvelle clé côté serveur.

### Déployer le relais sécurisé du formulaire

1. Dans Cloudflare, créez un widget Turnstile gratuit pour `magaboubacrine.github.io`, puis gardez sa clé secrète pour le Worker. La clé du site est publique et sera configurée dans le formulaire.
2. Dans `worker/`, connectez Wrangler à votre compte avec `npx wrangler login`. Ajoutez les secrets sans les mettre dans un fichier ou dans Git :

   ```sh
   npx wrangler secret put WEB3FORMS_ACCESS_KEY
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler deploy
   ```

   Saisissez la nouvelle clé Web3Forms et la clé secrète Turnstile dans les invites Wrangler. `worker/wrangler.toml` configure une limite de 5 requêtes par minute et par adresse IP (compteurs locaux à chaque centre Cloudflare, donc non globaux).
3. Remplacez `SET_WORKER_ENDPOINT` et `SET_TURNSTILE_SITE_KEY` dans `index.html` par l’URL `workers.dev` déployée et la clé publique du widget Turnstile. Le formulaire restera masqué tant que ces deux valeurs sont des placeholders. Publiez ensuite le site Pages.
4. Testez un envoi réel, puis révoquez toute ancienne clé exposée. La validation Turnstile est vérifiée par le Worker avant de contacter Web3Forms.

Les contrôles du Worker se testent avec `node --test worker/test/contact-worker.test.mjs`. Les variables secrètes sont liées au Worker, jamais au site statique. Ne partagez ni votre nouvelle clé Web3Forms, ni le secret Turnstile ; vous pouvez les saisir directement dans Wrangler.

La rubrique « Laboratoire interactif » présente d’abord les chaînes de Markov, puis des simulations pédagogiques lancées à la demande : optimisation fictive de la chaîne du froid, mouvement brownien, diffusion d’Ornstein–Uhlenbeck par Euler–Maruyama avec pas réglable, particules de Langevin en champ moyen, couplage illustrant la propagation du chaos et convergence empirique vers l’équilibre. La courbe de référence de la diffusion est la moyenne théorique continue, et non une trajectoire exacte. Le couplage en champ moyen réutilise le même bruit pour chaque paire de particules.

Les autres expériences sont regroupées dans des sections dépliables par thème ; refermer une section met ses animations en pause sans les réinitialiser.

Les trois chaînes de Markov comparent une trajectoire simulée, la loi exacte au pas courant et une distribution stationnaire calculée numériquement. La file d’attente discrète a une capacité de trois clients : à chaque pas, arrivée de probabilité 0,4 et départ de probabilité 0,6 sont indépendants ; une arrivée est refusée si la file est déjà pleine au début du pas.

Inspirées de [l’article sur l’ergodicité et le couplage synchrone](https://arxiv.org/abs/2509.03124), deux expériences comparent bruits communs et indépendants et simulent des particules cinétiques avec friction réglable. Les modèles linéaires et les trajectoires numériques illustrent les idées de l’article sans vérifier ses hypothèses générales ou ses bornes.

Inspirée de [l’article sur les flots de gradient de Wasserstein contraints](https://arxiv.org/abs/2610.06343v2), l’expérience gaussienne compare une moyenne fixée à une évolution libre. Elle affiche les moments exacts et l’entropie relative à l’équilibre de chaque mode ; elle ne simule ni particules ni schéma JKO.

Inspirée de la section 2.3 de [l’article sur les distributions quasi stationnaires](https://arxiv.org/abs/2506.21087v1), une trajectoire auto-interactive évolue par Euler avec h = 0,01 dans ]−1, 1[ et renaît à une position choisie uniformément dans son histoire à chaque sortie. L’histogramme représente la mesure d’occupation, tandis que la courbe de référence est la densité symétrique de la diffusion continue. La discrétisation et les fluctuations empêchent d’assimiler une réalisation finie à une preuve de convergence.
