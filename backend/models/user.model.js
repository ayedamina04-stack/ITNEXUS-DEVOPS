const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/mysql.con');

const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },

    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        set(v) { this.setDataValue('name', typeof v === 'string' ? v.trim() : v); },
        validate: {
            len: { args: [2, 100], msg: 'Le nom doit contenir entre 2 et 100 caractères' }
        }
    },

    email: {
        type: DataTypes.STRING(191),
        allowNull: false,
        unique: true,
        set(v) { this.setDataValue('email', typeof v === 'string' ? v.trim().toLowerCase() : v); },
        validate: { is: { args: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/], msg: 'Email invalide' } }
    },

    password: { type: DataTypes.STRING(255), allowNull: false },

    age: {
        type: DataTypes.INTEGER,
        allowNull: true,
        validate: { min: 13, max: 120 }
    },

    phone: { type: DataTypes.STRING(20), allowNull: true },
    address: { type: DataTypes.STRING(200), allowNull: true },

    role: {
        type: DataTypes.ENUM('user', 'admin', 'author'),
        allowNull: false,
        defaultValue: 'user'
    },

    bio: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },

    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
    tableName: 'users',
    timestamps: true,
    // Le mot de passe n'est jamais renvoyé, sauf avec User.scope('withPassword')
    defaultScope: { attributes: { exclude: ['password'] } },
    scopes: { withPassword: { attributes: { include: ['password'] } } }
});

User.prototype.toJSON = function () {
    const v = { ...this.get() };
    delete v.password;
    v._id = String(v.id);
    return v;
};

module.exports = User;
