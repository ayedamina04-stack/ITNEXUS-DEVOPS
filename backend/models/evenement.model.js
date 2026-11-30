const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/mysql.con');

const CATEGORIES = ['Conférence', 'Workshop', 'Hackathon', 'Formation', 'Networking', 'Compétition', 'Autre'];
const TYPES = ['Présentiel', 'En ligne', 'Hybride'];

const trimSetter = (field) => function (v) {
    this.setDataValue(field, typeof v === 'string' ? v.trim() : v);
};

const Evenement = sequelize.define('Evenement', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },

    title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        set: trimSetter('title'),
        validate: { len: { args: [5, 200], msg: 'Le titre doit contenir entre 5 et 200 caractères' } }
    },

    description: {
        type: DataTypes.TEXT,
        allowNull: false,
        set: trimSetter('description'),
        validate: { len: { args: [20, 65000], msg: 'La description doit contenir au moins 20 caractères' } }
    },

    imageUrl: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '', set: trimSetter('imageUrl') },

    location: {
        type: DataTypes.STRING(200),
        allowNull: false,
        set: trimSetter('location'),
        validate: { notEmpty: { msg: 'Le lieu est obligatoire' } }
    },

    city: { type: DataTypes.STRING(100), allowNull: false, defaultValue: '', set: trimSetter('city') },

    category: {
        type: DataTypes.ENUM(...CATEGORIES),
        allowNull: false,
        defaultValue: 'Autre',
        validate: { isIn: { args: [CATEGORIES], msg: 'Catégorie invalide' } }
    },

    type: {
        type: DataTypes.ENUM(...TYPES),
        allowNull: false,
        defaultValue: 'Présentiel',
        validate: { isIn: { args: [TYPES], msg: "Type d'événement invalide" } }
    },

    startDate: {
        type: DataTypes.DATE,
        allowNull: false,
        validate: { isDate: { msg: 'La date de début est invalide' } }
    },

    endDate: {
        type: DataTypes.DATE,
        allowNull: false,
        validate: { isDate: { msg: 'La date de fin est invalide' } }
    },

    registrationDeadline: {
        type: DataTypes.DATE,
        allowNull: false,
        validate: { isDate: { msg: "La date limite d'inscription est invalide" } }
    },

    capacity: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        validate: { min: { args: [1], msg: 'La capacité doit être au minimum de 1' } }
    },

    authorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },

    status: {
        type: DataTypes.ENUM('brouillon', 'publie'),
        allowNull: false,
        defaultValue: 'brouillon'
    },

    views: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
}, {
    tableName: 'evenements',
    timestamps: true,
    indexes: [
        { fields: ['status', 'startDate'] },
        { fields: ['city', 'category'] },
        { fields: ['authorId', 'createdAt'] },
        { type: 'FULLTEXT', fields: ['title', 'description'] }
    ],
    validate: {
        // Cohérence des dates (équivalent des validators Mongoose)
        datesCoherentes() {
            const start = new Date(this.startDate);
            const end = new Date(this.endDate);
            const deadline = new Date(this.registrationDeadline);

            if (end <= start) {
                throw new Error('La date de fin doit être après la date de début.');
            }
            if (deadline > start) {
                throw new Error("La date limite doit être avant ou le jour du début de l'événement.");
            }
        }
    }
});

Evenement.CATEGORIES = CATEGORIES;
Evenement.TYPES = TYPES;
module.exports = Evenement;
