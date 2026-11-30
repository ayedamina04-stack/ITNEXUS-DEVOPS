const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/mysql.con');

const CATEGORIES = [
    'Intelligence artificielle', 'Programmation', 'Cybersécurité',
    'Développement web', 'Data Science', 'Réseaux', 'Innovation', 'Autre'
];

const trimSetter = (field) => function (v) {
    this.setDataValue(field, typeof v === 'string' ? v.trim() : v);
};

const Article = sequelize.define('Article', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },

    titre: {
        type: DataTypes.STRING(200),
        allowNull: false,
        set: trimSetter('titre'),
        validate: { len: { args: [5, 200], msg: 'Le titre doit contenir entre 5 et 200 caractères' } }
    },

    contenu: {
        type: DataTypes.TEXT('long'),
        allowNull: false,
        set: trimSetter('contenu'),
        validate: { len: { args: [20, 10000000], msg: 'Le contenu doit contenir au moins 20 caractères' } }
    },

    resume: {
        type: DataTypes.STRING(500),
        allowNull: false,
        defaultValue: '',
        set: trimSetter('resume'),
        validate: { len: { args: [0, 500], msg: 'Le résumé ne doit pas dépasser 500 caractères' } }
    },

    urlImage: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '', set: trimSetter('urlImage') },
    urlSource: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '', set: trimSetter('urlSource') },

    auteurId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },

    categorie: {
        type: DataTypes.ENUM(...CATEGORIES),
        allowNull: false,
        defaultValue: 'Autre',
        validate: { isIn: { args: [CATEGORIES], msg: 'Catégorie invalide' } }
    },

    statut: {
        type: DataTypes.ENUM('brouillon', 'publie'),
        allowNull: false,
        defaultValue: 'brouillon'
    },

    datepub: { type: DataTypes.DATE, allowNull: true, defaultValue: null },

    vues: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
}, {
    tableName: 'articles',
    timestamps: true,
    indexes: [
        { fields: ['statut', 'datepub'] },
        { fields: ['categorie', 'statut'] },
        { fields: ['auteurId', 'createdAt'] },
        { type: 'FULLTEXT', fields: ['titre', 'contenu', 'resume'] }
    ]
});

Article.CATEGORIES = CATEGORIES;
module.exports = Article;
