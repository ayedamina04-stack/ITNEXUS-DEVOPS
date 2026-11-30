const { Op } = require('sequelize');
const {
    User,
    Article,
    ArticleCommentaire
} = require('../models');
const { articleJSON, commentaireJSON } = require('../utils/serializers');
const { HttpError, idValide, memeId, sendError, echapperLike } = require('../utils/helpers');

const auteurAttrs = ['id', 'name'];

// Relations chargées avec un article (équivalent des populate Mongoose)
const articleInclude = () => [
    { model: User, as: 'auteur', attributes: auteurAttrs },
    { model: User, as: 'likers', attributes: ['id'], through: { attributes: [] } },
    { model: User, as: 'favoriteurs', attributes: ['id'], through: { attributes: [] } },
    {
        model: ArticleCommentaire,
        as: 'commentaires',
        separate: true,
        order: [['createdAt', 'ASC']],
        include: [{ model: User, as: 'auteur', attributes: auteurAttrs }]
    }
];

const chargerArticle = (id, options = {}) =>
    Article.findOne({ where: { id, ...options }, include: articleInclude() });

// Vérifier si l'utilisateur peut gérer un article
const peutGerer = (article, user) =>
    user.role === 'admin' || memeId(article.auteurId, user.id);

// Vérifier si un article peut être consulté
const peutConsulter = (article, user) =>
    article.statut === 'publie' || (user && peutGerer(article, user));

const verifierId = (...ids) => {
    if (!ids.every(idValide)) {
        throw new HttpError(400, 'Identifiant invalide.');
    }
};

// Récupère un article publié (instance simple) ou lève une 404
const articlePublieOu404 = async (id) => {
    const article = await Article.findOne({ where: { id, statut: 'publie' } });
    if (!article) throw new HttpError(404, 'Article introuvable.');
    return article;
};


// ========================================
// 1. CRÉER UN ARTICLE
// ========================================
module.exports.creerArticle = async (req, res) => {
    try {
        const { titre, contenu, resume, urlImage, urlSource, categorie } = req.body;

        if (
            typeof titre !== 'string' ||
            typeof contenu !== 'string' ||
            titre.trim().length < 5 ||
            contenu.trim().length < 20
        ) {
            return res.status(400).json({
                message: 'Titre (5 caractères minimum) et contenu (20 caractères minimum) obligatoires.'
            });
        }

        const article = await Article.create({
            titre: titre.trim(),
            contenu: contenu.trim(),
            resume: resume || '',
            urlImage: urlImage || '',
            urlSource: urlSource || '',
            categorie: categorie || 'Autre',
            auteurId: req.user.id,
            statut: 'brouillon'
        });

        return res.status(201).json({
            message: 'Article créé en brouillon.',
            article: articleJSON(article)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la création de l’article.');
    }
};


// ========================================
// 2. RECHERCHER LES ARTICLES
// ========================================
module.exports.rechercherArticles = async (req, res) => {
    try {
        const { motCle = '', categorie } = req.query;

        const where = {};

        // Les utilisateurs publics ne voient que les articles publiés
        if (!req.user || req.user.role === 'user') {
            where.statut = 'publie';
        }

        if (typeof categorie === 'string' && categorie) {
            where.categorie = categorie;
        }

        if (typeof motCle === 'string' && motCle.trim()) {
            const motif = `%${echapperLike(motCle.trim())}%`;
            where[Op.or] = [
                { titre: { [Op.like]: motif } },
                { contenu: { [Op.like]: motif } },
                { resume: { [Op.like]: motif } }
            ];
        }

        const articles = await Article.findAll({
            where,
            include: articleInclude(),
            order: [['datepub', 'DESC'], ['id', 'DESC']]
        });

        return res.status(200).json(articles.map(articleJSON));

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la recherche des articles.');
    }
};


// ========================================
// 3. CONSULTER UN ARTICLE
// ========================================
module.exports.getArticleById = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await chargerArticle(req.params.id);

        if (!article || !peutConsulter(article, req.user)) {
            return res.status(404).json({ message: 'Article introuvable.' });
        }

        return res.status(200).json(articleJSON(article));

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la consultation.');
    }
};


// ========================================
// 4. MODIFIER UN ARTICLE
// ========================================
module.exports.mettreAJourArticle = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await Article.findByPk(req.params.id);

        if (!article) {
            return res.status(404).json({ message: 'Article introuvable.' });
        }

        if (!peutGerer(article, req.user)) {
            return res.status(403).json({ message: 'Vous ne pouvez pas modifier cet article.' });
        }

        const champsAutorises = ['titre', 'contenu', 'resume', 'urlImage', 'urlSource', 'categorie'];

        champsAutorises.forEach((champ) => {
            if (req.body[champ] !== undefined) {
                article[champ] = req.body[champ];
            }
        });

        await article.save();

        return res.status(200).json({
            message: 'Article modifié avec succès.',
            article: articleJSON(article)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la modification.');
    }
};


// ========================================
// 5. SUPPRIMER UN ARTICLE
// ========================================
module.exports.supprimerArticle = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await Article.findByPk(req.params.id);

        if (!article) {
            return res.status(404).json({ message: 'Article introuvable.' });
        }

        if (!peutGerer(article, req.user)) {
            return res.status(403).json({ message: 'Vous ne pouvez pas supprimer cet article.' });
        }

        await article.destroy();

        return res.status(200).json({ message: 'Article supprimé avec succès.' });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la suppression.');
    }
};


// ========================================
// 6. PUBLIER UN ARTICLE
// ========================================
module.exports.publierArticle = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await Article.findByPk(req.params.id);

        if (!article) {
            return res.status(404).json({ message: 'Article introuvable.' });
        }

        if (!peutGerer(article, req.user)) {
            return res.status(403).json({ message: 'Action interdite.' });
        }

        article.statut = 'publie';
        article.datepub = new Date();

        await article.save();

        return res.status(200).json({
            message: 'Article publié avec succès.',
            article: articleJSON(article)
        });

    } catch (error) {
        if (error instanceof HttpError) return sendError(res, error);
        console.error(error);
        return res.status(400).json({ message: 'Impossible de publier cet article.' });
    }
};


// ========================================
// 7. DÉPUBLIER UN ARTICLE
// ========================================
module.exports.depublierArticle = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await Article.findByPk(req.params.id);

        if (!article) {
            return res.status(404).json({ message: 'Article introuvable.' });
        }

        if (!peutGerer(article, req.user)) {
            return res.status(403).json({ message: 'Action interdite.' });
        }

        article.statut = 'brouillon';
        article.datepub = null;

        await article.save();

        return res.status(200).json({
            message: 'Article dépublié.',
            article: articleJSON(article)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la dépublication.');
    }
};


// ========================================
// 8. INCRÉMENTER LES VUES
// ========================================
module.exports.incrementerVues = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await articlePublieOu404(req.params.id);

        await article.increment('vues');
        await article.reload();

        return res.status(200).json({
            message: 'Vue enregistrée.',
            vues: article.vues
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de l’incrémentation des vues.');
    }
};


// ========================================
// 9. AIMER / RETIRER UN LIKE
// ========================================
module.exports.toggleLike = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await articlePublieOu404(req.params.id);

        const dejaLike = await article.hasLiker(req.user.id);

        if (dejaLike) {
            await article.removeLiker(req.user.id);
        } else {
            await article.addLiker(req.user.id);
        }

        return res.status(200).json({
            message: dejaLike ? 'Like retiré.' : 'Article aimé.',
            likes: await article.countLikers(),
            liked: !dejaLike
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors du like.');
    }
};


// ========================================
// 10. AJOUTER / RETIRER DES FAVORIS
// ========================================
module.exports.toggleFavori = async (req, res) => {
    try {
        verifierId(req.params.id);

        const article = await articlePublieOu404(req.params.id);

        const dejaFavori = await article.hasFavoriteur(req.user.id);

        if (dejaFavori) {
            await article.removeFavoriteur(req.user.id);
        } else {
            await article.addFavoriteur(req.user.id);
        }

        return res.status(200).json({
            message: dejaFavori ? 'Article retiré des favoris.' : 'Article ajouté aux favoris.',
            favoris: await article.countFavoriteurs(),
            saved: !dejaFavori
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la gestion des favoris.');
    }
};


// ========================================
// 11. AJOUTER UN COMMENTAIRE
// ========================================
module.exports.ajouterCommentaire = async (req, res) => {
    try {
        const { contenu } = req.body;

        verifierId(req.params.id);

        if (typeof contenu !== 'string' || !contenu.trim()) {
            return res.status(400).json({ message: 'Le commentaire est obligatoire.' });
        }

        const article = await articlePublieOu404(req.params.id);

        await ArticleCommentaire.create({
            articleId: article.id,
            auteurId: req.user.id,
            contenu: contenu.trim()
        });

        const commentaires = await ArticleCommentaire.findAll({
            where: { articleId: article.id },
            include: [{ model: User, as: 'auteur', attributes: auteurAttrs }],
            order: [['createdAt', 'ASC'], ['id', 'ASC']]
        });

        return res.status(201).json({
            message: 'Commentaire ajouté.',
            commentaires: commentaires.map(commentaireJSON)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de l’ajout du commentaire.');
    }
};


// ========================================
// 12. SUPPRIMER UN COMMENTAIRE
// ========================================
module.exports.supprimerCommentaire = async (req, res) => {
    try {
        verifierId(req.params.id, req.params.commentaireId);

        const article = await Article.findByPk(req.params.id);

        if (!article) {
            return res.status(404).json({ message: 'Article introuvable.' });
        }

        const commentaire = await ArticleCommentaire.findOne({
            where: { id: req.params.commentaireId, articleId: article.id }
        });

        if (!commentaire) {
            return res.status(404).json({ message: 'Commentaire introuvable.' });
        }

        const estAdmin = req.user.role === 'admin';
        const estAuteur = memeId(commentaire.auteurId, req.user.id);

        if (!estAdmin && !estAuteur) {
            return res.status(403).json({
                message: 'Vous ne pouvez supprimer que vos propres commentaires.'
            });
        }

        await commentaire.destroy();

        return res.status(200).json({ message: 'Commentaire supprimé.' });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la suppression du commentaire.');
    }
};


// ========================================
// 13. GÉNÉRER UN RÉSUMÉ
// ========================================
module.exports.genererResume = async (req, res) => {
    try {
        const { contenu } = req.body;

        if (typeof contenu !== 'string' || !contenu.trim()) {
            return res.status(400).json({ message: 'Le contenu est obligatoire.' });
        }

        const texte = contenu.trim();
        const resume = texte.length > 160
            ? texte.substring(0, 157) + '...'
            : texte;

        return res.status(200).json({ resume });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la génération du résumé.');
    }
};


// ========================================
// 14. SUGGÉRER UNE CATÉGORIE
// ========================================
module.exports.suggérerCategorie = async (req, res) => {
    try {
        const { titre = '', contenu = '' } = req.body;

        if (typeof titre !== 'string' || typeof contenu !== 'string') {
            return res.status(400).json({ message: 'Données invalides.' });
        }

        const texte = `${titre} ${contenu}`.toLowerCase();

        let categorie = 'Autre';

        if (/intelligence artificielle|machine learning|deep learning|chatgpt|ia\b/.test(texte)) {
            categorie = 'Intelligence artificielle';
        } else if (/cybersécurité|cybersecurity|hacking|phishing|malware|sécurité informatique/.test(texte)) {
            categorie = 'Cybersécurité';
        } else if (/javascript|node\.?js|react|html|css|frontend|backend|développement web/.test(texte)) {
            categorie = 'Développement web';
        } else if (/python|java|programmation|algorithme|c\+\+/.test(texte)) {
            categorie = 'Programmation';
        } else if (/data science|big data|analyse de données|machine learning/.test(texte)) {
            categorie = 'Data Science';
        } else if (/réseau|network|cloud|serveur|infrastructure/.test(texte)) {
            categorie = 'Réseaux';
        } else if (/innovation|startup|technologie|technologies/.test(texte)) {
            categorie = 'Innovation';
        }

        return res.status(200).json({ categorie });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la suggestion de catégorie.');
    }
};
