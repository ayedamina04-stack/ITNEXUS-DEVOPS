class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// Les identifiants MySQL sont des entiers positifs
const idValide = (id) => /^\d{1,10}$/.test(String(id)) && Number(id) > 0;

const memeId = (a, b) => Number(a) === Number(b);

// Réponse d'erreur centralisée
const sendError = (res, error, fallbackMessage = 'Erreur interne du serveur.') => {
    if (error instanceof HttpError) {
        return res.status(error.status).json({ message: error.message });
    }

    if (error.name === 'SequelizeValidationError') {
        const message = error.errors
            .map((e) => (e.type === 'notNull Violation'
                ? `Le champ ${e.path} est obligatoire.`
                : e.message))
            .join(' ');
        return res.status(400).json({ message });
    }

    if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json({ message: 'Cette adresse email est déjà utilisée.' });
    }

    console.error(error);
    return res.status(500).json({ message: fallbackMessage });
};

// Échappe les caractères spéciaux d'un motif LIKE
const echapperLike = (texte) => texte.replace(/[\\%_]/g, '\\$&');

module.exports = { HttpError, idValide, memeId, sendError, echapperLike };
