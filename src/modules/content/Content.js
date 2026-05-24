import { DataTypes } from 'sequelize';
import sequelize from '../../config/database.js';
import Category from '../category/Category.js';

const Content = sequelize.define('Content', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  categoryId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'categories', key: 'id' } },
  title: { type: DataTypes.STRING, allowNull: false },
  body: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.ENUM('draft', 'published'), defaultValue: 'draft' }
}, { tableName: 'contents', timestamps: true });

Content.belongsTo(Category, { foreignKey: 'categoryId' });
Category.hasMany(Content, { foreignKey: 'categoryId' });

export default Content;
