import { DataTypes } from 'sequelize';
import sequelize from '../../config/database.js';
import User from '../user/User.js';
import Content from '../content/Content.js';

const Rating = sequelize.define('Rating', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  contentId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'contents', key: 'id' } },
  stars: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } }
}, { tableName: 'ratings', timestamps: true });

Rating.belongsTo(User, { foreignKey: 'userId' });
Rating.belongsTo(Content, { foreignKey: 'contentId' });
Content.hasMany(Rating, { foreignKey: 'contentId' });

export default Rating;
