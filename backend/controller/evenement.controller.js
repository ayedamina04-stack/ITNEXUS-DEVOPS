const { Op } = require('sequelize');
const {
    sequelize,
    User,
    Evenement,
    EvenementCommentaire,
    Inscription
} = require('../models');
const { evenementJSON, commentaireJSON } = require('../utils/serializers');
const { HttpError, idValide, memeId, sendError, echapperLike } = require('../utils/helpers');

const auteurAttrs = ['id', 'name'];

// Relations chargées avec un événement (équivalent des populate Mongoose)
const evenementInclude = ({ commentAuthors = false } = {}) => [
    { model: User, as: 'author', attributes: auteurAttrs },
    { model: User, as: 'likers', attributes: ['id'], through: { attributes: [] } },
    { model: User, as: 'favoriteurs', attributes: ['id'], through: { attributes: [] } },
    {
        model: EvenementCommentaire,
        as: 'comments',
        separate: true,
        order: [['createdAt', 'ASC']],
        include: commentAuthors
            ? [{ model: User, as: 'auteur', attributes: auteurAttrs }]
            : []
    },
    {
        model: Inscription,
        as: 'registrations',
        separate: true,
        order: [['createdAt', 'ASC']]
    }
];

const peutGerer = (evenement, user) =>
    user.role === 'admin' || memeId(evenement.authorId, user.id);

const verifierId = (...ids) => {
    if (!ids.every(idValide)) {
        throw new HttpError(400, 'Identifiant invalide.');
    }
};

const evenementOu404 = async (id, options = {}) => {
    const evenement = await Evenement.findOne({ where: { id, ...options } });
    if (!evenement) throw new HttpError(404, 'Événement introuvable.');
    return evenement;
};

const evenementPublieOu404 = (id) => evenementOu404(id, { status: 'publie' });

const evenementGerableOu404 = async (id, user, messageInterdit) => {
    const evenement = await evenementOu404(id);
    if (!peutGerer(evenement, user)) throw new HttpError(403, messageInterdit);
    return evenement;
};


// ========================================
// 1. CREER UN EVENEMENT
// ========================================
module.exports.createEvenement = async (req, res) => {
    try {
        const {
            title, description, imageUrl, location, city, category,
            type, startDate, endDate, registrationDeadline, capacity
        } = req.body;

        if (
            typeof title !== 'string' ||
            typeof description !== 'string' ||
            typeof location !== 'string' ||
            !title.trim() ||
            !description.trim() ||
            !location.trim()
        ) {
            return res.status(400).json({
                message: 'Titre, description et lieu obligatoires.'
            });
        }

        const evenement = await Evenement.create({
            title: title.trim(),
            description: description.trim(),
            imageUrl: imageUrl || '',
            location: location.trim(),
            city: city || '',
            category: category || 'Autre',
            type: type || 'Présentiel',
            startDate,
            endDate,
            registrationDeadline,
            capacity,
            authorId: req.user.id,
            status: 'brouillon'
        });

        return res.status(201).json({
            message: 'Événement créé en brouillon.',
            evenement: evenementJSON(evenement)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la création de l’événement.');
    }
};


// ========================================
// 2. RECHERCHER LES EVENEMENTS PUBLIES
// ========================================
module.exports.getEvenements = async (req, res) => {
    try {
        const { motCle, city, category, type, date } = req.query;

        const where = { status: 'publie' };

        if (typeof city === 'string' && city) where.city = city;
        if (typeof category === 'string' && category) where.category = category;
        if (typeof type === 'string' && type) where.type = type;

        if (date) {
            const dateRecherchee = new Date(date);

            if (Number.isNaN(dateRecherchee.getTime())) {
                return res.status(400).json({ message: 'Date de recherche invalide.' });
            }

            const debutJour = new Date(dateRecherchee);
            debutJour.setHours(0, 0, 0, 0);

            const finJour = new Date(dateRecherchee);
            finJour.setHours(23, 59, 59, 999);

            where.startDate = { [Op.between]: [debutJour, finJour] };
        }

        if (typeof motCle === 'string' && motCle.trim()) {
            const motif = `%${echapperLike(motCle.trim())}%`;
            where[Op.or] = [
                { title: { [Op.like]: motif } },
                { description: { [Op.like]: motif } }
            ];
        }

        const evenements = await Evenement.findAll({
            where,
            include: evenementInclude(),
            order: [['startDate', 'ASC'], ['id', 'ASC']]
        });

        return res.status(200).json(evenements.map(evenementJSON));

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la recherche des événements.');
    }
};


// ========================================
// 3. CONSULTER UN EVENEMENT PUBLIE
// ========================================
module.exports.getEvenementById = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await Evenement.findOne({
            where: { id: req.params.id, status: 'publie' },
            include: evenementInclude({ commentAuthors: true })
        });

        if (!evenement) {
            return res.status(404).json({ message: 'Événement introuvable.' });
        }

        return res.status(200).json(evenementJSON(evenement));

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la consultation.');
    }
};


// ========================================
// 4. MODIFIER UN EVENEMENT
// ========================================
module.exports.updateEvenement = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementGerableOu404(
            req.params.id, req.user, 'Vous ne pouvez pas modifier cet événement.'
        );

        const champsAutorises = [
            'title', 'description', 'imageUrl', 'location', 'city', 'category',
            'type', 'startDate', 'endDate', 'registrationDeadline', 'capacity'
        ];

        champsAutorises.forEach((champ) => {
            if (req.body[champ] !== undefined) {
                evenement[champ] = req.body[champ];
            }
        });

        const nombreInscrits = await Inscription.count({
            where: { evenementId: evenement.id }
        });

        if (evenement.capacity < nombreInscrits) {
            return res.status(400).json({
                message: 'La capacité ne peut pas être inférieure au nombre d’inscrits.'
            });
        }

        await evenement.save();

        return res.status(200).json({
            message: 'Événement modifié avec succès.',
            evenement: evenementJSON(evenement)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la modification.');
    }
};


// ========================================
// 5. SUPPRIMER UN EVENEMENT
// ========================================
module.exports.deleteEvenement = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementGerableOu404(
            req.params.id, req.user, 'Vous ne pouvez pas supprimer cet événement.'
        );

        await evenement.destroy();

        return res.status(200).json({ message: 'Événement supprimé avec succès.' });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la suppression.');
    }
};


// ========================================
// 6. PUBLIER UN EVENEMENT
// ========================================
module.exports.publierEvenement = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementGerableOu404(
            req.params.id, req.user, 'Action interdite.'
        );

        evenement.status = 'publie';
        await evenement.save();

        return res.status(200).json({
            message: 'Événement publié avec succès.',
            evenement: evenementJSON(evenement)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la publication.');
    }
};


// ========================================
// 7. DEPUBLIER UN EVENEMENT
// ========================================
module.exports.depublierEvenement = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementGerableOu404(
            req.params.id, req.user, 'Action interdite.'
        );

        evenement.status = 'brouillon';
        await evenement.save();

        return res.status(200).json({
            message: 'Événement dépublié.',
            evenement: evenementJSON(evenement)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la dépublication.');
    }
};


// ========================================
// 8. S'INSCRIRE A UN EVENEMENT
// ========================================
module.exports.inscrireEvenement = async (req, res) => {
    // Transaction + verrou de ligne : évite de dépasser la capacité
    // si plusieurs personnes s'inscrivent en même temps.
    const transaction = await sequelize.transaction();

    try {
        verifierId(req.params.id);

        const evenement = await Evenement.findOne({
            where: { id: req.params.id, status: 'publie' },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!evenement) {
            throw new HttpError(404, 'Événement introuvable.');
        }

        const maintenant = new Date();

        if (maintenant > evenement.registrationDeadline) {
            throw new HttpError(400, 'La date limite d’inscription est dépassée.');
        }

        if (maintenant >= evenement.startDate) {
            throw new HttpError(400, 'Cet événement a déjà commencé.');
        }

        const dejaInscrit = await Inscription.findOne({
            where: { evenementId: evenement.id, utilisateurId: req.user.id },
            transaction
        });

        if (dejaInscrit) {
            throw new HttpError(409, 'Vous êtes déjà inscrit à cet événement.');
        }

        const nombreInscrits = await Inscription.count({
            where: { evenementId: evenement.id },
            transaction
        });

        if (nombreInscrits >= evenement.capacity) {
            throw new HttpError(400, 'Désolé, cet événement est complet.');
        }

        await Inscription.create(
            { evenementId: evenement.id, utilisateurId: req.user.id },
            { transaction }
        );

        await transaction.commit();

        return res.status(201).json({
            message: 'Inscription réussie !',
            nombreInscrits: nombreInscrits + 1
        });

    } catch (error) {
        await transaction.rollback();
        return sendError(res, error, 'Erreur lors de l’inscription.');
    }
};


// ========================================
// 9. ANNULER SON INSCRIPTION
// ========================================
module.exports.annulerInscription = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementOu404(req.params.id);

        const inscription = await Inscription.findOne({
            where: { evenementId: evenement.id, utilisateurId: req.user.id }
        });

        if (!inscription) {
            return res.status(404).json({
                message: 'Vous n’êtes pas inscrit à cet événement.'
            });
        }

        await inscription.destroy();

        return res.status(200).json({
            message: 'Inscription annulée.',
            nombreInscrits: await Inscription.count({ where: { evenementId: evenement.id } })
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de l’annulation.');
    }
};


// ========================================
// 10. AIMER / RETIRER UN LIKE
// ========================================
module.exports.toggleLike = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementPublieOu404(req.params.id);

        const dejaLike = await evenement.hasLiker(req.user.id);

        if (dejaLike) {
            await evenement.removeLiker(req.user.id);
        } else {
            await evenement.addLiker(req.user.id);
        }

        return res.status(200).json({
            message: dejaLike ? 'Like retiré.' : 'Événement aimé.',
            likes: await evenement.countLikers(),
            liked: !dejaLike
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors du like.');
    }
};


// ========================================
// 11. AJOUTER / RETIRER DES FAVORIS
// ========================================
module.exports.toggleFavori = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementPublieOu404(req.params.id);

        const dejaFavori = await evenement.hasFavoriteur(req.user.id);

        if (dejaFavori) {
            await evenement.removeFavoriteur(req.user.id);
        } else {
            await evenement.addFavoriteur(req.user.id);
        }

        return res.status(200).json({
            message: dejaFavori
                ? 'Événement retiré des favoris.'
                : 'Événement ajouté aux favoris.',
            favoris: await evenement.countFavoriteurs(),
            saved: !dejaFavori
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la gestion des favoris.');
    }
};


// ========================================
// 12. AJOUTER UN COMMENTAIRE
// ========================================
module.exports.ajouterCommentaire = async (req, res) => {
    try {
        const { contenu } = req.body;

        verifierId(req.params.id);

        if (typeof contenu !== 'string' || !contenu.trim()) {
            return res.status(400).json({ message: 'Le commentaire est obligatoire.' });
        }

        const evenement = await evenementPublieOu404(req.params.id);

        await EvenementCommentaire.create({
            evenementId: evenement.id,
            auteurId: req.user.id,
            contenu: contenu.trim()
        });

        const comments = await EvenementCommentaire.findAll({
            where: { evenementId: evenement.id },
            include: [{ model: User, as: 'auteur', attributes: auteurAttrs }],
            order: [['createdAt', 'ASC'], ['id', 'ASC']]
        });

        return res.status(201).json({
            message: 'Commentaire ajouté.',
            comments: comments.map(commentaireJSON)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de l’ajout du commentaire.');
    }
};


// Récupère un commentaire d'un événement et vérifie les droits
const commentaireGerableOu404 = async (req, messageInterdit) => {
    verifierId(req.params.id, req.params.commentaireId);

    const evenement = await evenementOu404(req.params.id);

    const commentaire = await EvenementCommentaire.findOne({
        where: { id: req.params.commentaireId, evenementId: evenement.id }
    });

    if (!commentaire) {
        throw new HttpError(404, 'Commentaire introuvable.');
    }

    const estAdmin = req.user.role === 'admin';
    const estAuteur = memeId(commentaire.auteurId, req.user.id);

    if (!estAdmin && !estAuteur) {
        throw new HttpError(403, messageInterdit);
    }

    return commentaire;
};


// ========================================
// 13. SUPPRIMER UN COMMENTAIRE
// ========================================
module.exports.supprimerCommentaire = async (req, res) => {
    try {
        const commentaire = await commentaireGerableOu404(
            req, 'Vous ne pouvez supprimer que vos propres commentaires.'
        );

        await commentaire.destroy();

        return res.status(200).json({ message: 'Commentaire supprimé.' });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la suppression du commentaire.');
    }
};


// ========================================
// 14. INCREMENTER LES VUES
// ========================================
module.exports.incrementerVues = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await evenementPublieOu404(req.params.id);

        await evenement.increment('views');
        await evenement.reload();

        return res.status(200).json({
            message: 'Vue enregistrée.',
            views: evenement.views
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de l’incrémentation des vues.');
    }
};


// ========================================
// 15. CONSULTER MES EVENEMENTS
// ========================================
module.exports.getMesEvenements = async (req, res) => {
    try {
        const where = {};

        if (req.user.role !== 'admin') {
            where.authorId = req.user.id;
        }

        const evenements = await Evenement.findAll({
            where,
            include: evenementInclude(),
            order: [['createdAt', 'DESC'], ['id', 'DESC']]
        });

        return res.status(200).json(evenements.map(evenementJSON));

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la récupération de vos événements.');
    }
};


// ========================================
// 16. CONSULTER UN DE MES EVENEMENTS
// ========================================
module.exports.getMonEvenementById = async (req, res) => {
    try {
        verifierId(req.params.id);

        const evenement = await Evenement.findByPk(req.params.id, {
            include: evenementInclude({ commentAuthors: true })
        });

        if (!evenement) {
            return res.status(404).json({ message: 'Événement introuvable.' });
        }

        if (!peutGerer(evenement, req.user)) {
            return res.status(403).json({
                message: 'Vous ne pouvez pas consulter cet événement.'
            });
        }

        return res.status(200).json(evenementJSON(evenement));

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la consultation de l’événement.');
    }
};


// ========================================
// 17. MODIFIER UN COMMENTAIRE
// ========================================
module.exports.modifierCommentaire = async (req, res) => {
    try {
        const { contenu } = req.body;

        verifierId(req.params.id, req.params.commentaireId);

        if (typeof contenu !== 'string' || !contenu.trim()) {
            return res.status(400).json({ message: 'Le commentaire est obligatoire.' });
        }

        const commentaire = await commentaireGerableOu404(
            req, 'Vous ne pouvez modifier que vos propres commentaires.'
        );

        commentaire.contenu = contenu.trim();
        await commentaire.save();

        return res.status(200).json({
            message: 'Commentaire modifié avec succès.',
            commentaire: commentaireJSON(commentaire)
        });

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la modification du commentaire.');
    }
};


// ========================================
// 18. CONSULTER MES INSCRIPTIONS
// ========================================
module.exports.getMesInscriptions = async (req, res) => {
    try {
        const inscriptions = await Inscription.findAll({
            where: { utilisateurId: req.user.id },
            attributes: ['evenementId']
        });

        const ids = inscriptions.map((i) => i.evenementId);

        if (ids.length === 0) {
            return res.status(200).json([]);
        }

        const evenements = await Evenement.findAll({
            where: { id: { [Op.in]: ids } },
            include: evenementInclude(),
            order: [['startDate', 'ASC'], ['id', 'ASC']]
        });

        return res.status(200).json(evenements.map(evenementJSON));

    } catch (error) {
        return sendError(res, error, 'Erreur lors de la récupération de vos inscriptions.');
    }
};
