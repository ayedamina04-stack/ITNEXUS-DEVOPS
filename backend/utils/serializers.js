// Ces fonctions renvoient exactement le même format JSON qu'avec MongoDB/Mongoose
// (_id en texte, tableaux likes / comments / registrations, auteur "populé"),
// afin que le frontend React fonctionne sans aucune modification.

const idStr = (v) => (v === null || v === undefined ? v : String(v));

const userRef = (user, fallbackId) =>
    user ? { _id: String(user.id), name: user.name } : idStr(fallbackId);

const commentaireJSON = (c) => ({
    _id: String(c.id),
    auteur: userRef(c.auteur, c.auteurId),
    contenu: c.contenu,
    datecreation: c.createdAt
});

const articleJSON = (article) => {
    const a = article.get({ plain: true });

    return {
        _id: String(a.id),
        titre: a.titre,
        contenu: a.contenu,
        resume: a.resume,
        urlImage: a.urlImage,
        urlSource: a.urlSource,
        auteur: userRef(a.auteur, a.auteurId),
        categorie: a.categorie,
        statut: a.statut,
        datepub: a.datepub,
        vues: a.vues,
        likes: (a.likers || []).map((u) => String(u.id)),
        favoris: (a.favoriteurs || []).map((u) => String(u.id)),
        commentaires: (a.commentaires || []).map(commentaireJSON),
        createdAt: a.createdAt,
        updatedAt: a.updatedAt
    };
};

const evenementJSON = (evenement) => {
    const e = evenement.get({ plain: true });

    return {
        _id: String(e.id),
        title: e.title,
        description: e.description,
        imageUrl: e.imageUrl,
        location: e.location,
        city: e.city,
        category: e.category,
        type: e.type,
        startDate: e.startDate,
        endDate: e.endDate,
        registrationDeadline: e.registrationDeadline,
        capacity: e.capacity,
        author: userRef(e.author, e.authorId),
        status: e.status,
        registrations: (e.registrations || []).map((r) => ({
            _id: String(r.id),
            utilisateur: String(r.utilisateurId),
            dateInscription: r.createdAt
        })),
        likes: (e.likers || []).map((u) => String(u.id)),
        favorites: (e.favoriteurs || []).map((u) => String(u.id)),
        comments: (e.comments || []).map(commentaireJSON),
        views: e.views,
        createdAt: e.createdAt,
        updatedAt: e.updatedAt
    };
};

module.exports = { commentaireJSON, articleJSON, evenementJSON };
