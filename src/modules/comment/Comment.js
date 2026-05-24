import { DataTypes } from 'sequelize';
import sequelize from '../../config/database.js';
import User from '../user/User.js';
import Content from '../content/Content.js';

const Comment = sequelize.define('Comment', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  contentId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'contents', key: 'id' } },
  body: { type: DataTypes.TEXT, allowNull: false }
}, { tableName: 'comments', timestamps: true });

Comment.belongsTo(User, { foreignKey: 'userId' });
Comment.belongsTo(Content, { foreignKey: 'contentId' });
Content.hasMany(Comment, { foreignKey: 'contentId' });

export default Comment;
