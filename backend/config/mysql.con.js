const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
    process.env.DB_NAME || 'itnexus_tn',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        dialect: 'mysql',
        logging: false,
        define: {
            charset: 'utf8mb4',
            collate: 'utf8mb4_unicode_ci'
        }
    }
);

module.exports.sequelize = sequelize;

module.exports.connectToMySQL = async () => {
    try {
        await sequelize.authenticate();
        console.log('Connexion à MySQL réussie');

        // Les modèles doivent être chargés avant la synchronisation
        require('../models');

        if (process.env.DB_SYNC !== 'false') {
            await sequelize.sync();
            console.log('Tables MySQL synchronisées');
        }
    } catch (error) {
        console.error(`Erreur de connexion à MySQL : ${error.message}`);
        throw error;
    }
};
