import { DataTypes } from 'sequelize';
import sequelize from '../../config/database.js';
import User from '../user/User.js';

const Measurement = sequelize.define('Measurement', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  category: { type: DataTypes.ENUM('cardiac', 'diabetes', 'weight', 'other'), allowNull: false },
  type: { type: DataTypes.STRING, allowNull: false },
  value: { type: DataTypes.FLOAT, allowNull: false },
  unit: { type: DataTypes.STRING, allowNull: false },
  measuredAt: { type: DataTypes.DATE, allowNull: false },
  notes: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'measurements', timestamps: true });

Measurement.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Measurement, { foreignKey: 'userId' });

export default Measurement;
