import { DataTypes } from 'sequelize';
import sequelize from '../../config/database.js';
import User from '../user/User.js';

const Reminder = sequelize.define('Reminder', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  title: { type: DataTypes.STRING, allowNull: false },
  type: { type: DataTypes.ENUM('medication', 'appointment', 'measurement', 'other'), allowNull: false },
  frequency: { type: DataTypes.ENUM('daily', 'weekly', 'once'), allowNull: false },
  time: { type: DataTypes.TIME, allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: true },
  active: { type: DataTypes.BOOLEAN, defaultValue: true }
}, { tableName: 'reminders', timestamps: true });

Reminder.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Reminder, { foreignKey: 'userId' });

export default Reminder;
