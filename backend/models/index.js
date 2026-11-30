const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/mysql.con');

const User = require('./user.model');
const Article = require('./article.model');
const Evenement = require('./evenement.model');

const fk = (name) => ({ name, allowNull: false });

// ---------- Tables de commentaires ----------
const commentaireAttrs = () => ({
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    contenu: {
        type: DataTypes.STRING(1000),
        allowNull: false,
        set(v) { this.setDataValue('contenu', typeof v === 'string' ? v.trim() : v); },
        validate: { len: { args: [1, 1000], msg: 'Le commentaire doit contenir entre 1 et 1000 caractères' } }
    }
});

const ArticleCommentaire = sequelize.define('ArticleCommentaire', commentaireAttrs(), {
    tableName: 'article_commentaires',
    timestamps: true,
    updatedAt: false
});

const EvenementCommentaire = sequelize.define('EvenementCommentaire', commentaireAttrs(), {
    tableName: 'evenement_commentaires',
    timestamps: true,
    updatedAt: false
});

// ---------- Inscriptions aux événements ----------
const Inscription = sequelize.define('Inscription', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true }
}, {
    tableName: 'inscriptions',
    timestamps: true,
    updatedAt: false,
    indexes: [{ unique: true, fields: ['evenementId', 'utilisateurId'] }]
});

// ---------- Auteurs ----------
Article.belongsTo(User, { as: 'auteur', foreignKey: fk('auteurId'), onDelete: 'CASCADE' });
User.hasMany(Article, { foreignKey: 'auteurId', onDelete: 'CASCADE' });

Evenement.belongsTo(User, { as: 'author', foreignKey: fk('authorId'), onDelete: 'CASCADE' });
User.hasMany(Evenement, { foreignKey: 'authorId', onDelete: 'CASCADE' });

// ---------- Likes / favoris (tables de liaison) ----------
Article.belongsToMany(User, { as: 'likers', through: 'article_likes', foreignKey: 'articleId', otherKey: 'userId', timestamps: false });
Article.belongsToMany(User, { as: 'favoriteurs', through: 'article_favoris', foreignKey: 'articleId', otherKey: 'userId', timestamps: false });

Evenement.belongsToMany(User, { as: 'likers', through: 'evenement_likes', foreignKey: 'evenementId', otherKey: 'userId', timestamps: false });
Evenement.belongsToMany(User, { as: 'favoriteurs', through: 'evenement_favoris', foreignKey: 'evenementId', otherKey: 'userId', timestamps: false });

// ---------- Commentaires ----------
Article.hasMany(ArticleCommentaire, { as: 'commentaires', foreignKey: fk('articleId'), onDelete: 'CASCADE' });
ArticleCommentaire.belongsTo(Article, { foreignKey: fk('articleId') });
ArticleCommentaire.belongsTo(User, { as: 'auteur', foreignKey: fk('auteurId'), onDelete: 'CASCADE' });

Evenement.hasMany(EvenementCommentaire, { as: 'comments', foreignKey: fk('evenementId'), onDelete: 'CASCADE' });
EvenementCommentaire.belongsTo(Evenement, { foreignKey: fk('evenementId') });
EvenementCommentaire.belongsTo(User, { as: 'auteur', foreignKey: fk('auteurId'), onDelete: 'CASCADE' });

// ---------- Inscriptions ----------
Evenement.hasMany(Inscription, { as: 'registrations', foreignKey: fk('evenementId'), onDelete: 'CASCADE' });
Inscription.belongsTo(Evenement, { foreignKey: fk('evenementId') });
Inscription.belongsTo(User, { as: 'utilisateur', foreignKey: fk('utilisateurId'), onDelete: 'CASCADE' });

module.exports = {
    sequelize,
    User,
    Article,
    Evenement,
    ArticleCommentaire,
    EvenementCommentaire,
    Inscription
};
