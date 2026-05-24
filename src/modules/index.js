import sequelize from '../config/database.js';
import User from './user/User.js';
import Category from './category/Category.js';
import Measurement from './measurement/Measurement.js';
import Reminder from './reminder/Reminder.js';
import Content from './content/Content.js';
import Comment from './comment/Comment.js';
import Rating from './rating/Rating.js';

export { sequelize, User, Category, Measurement, Reminder, Content, Comment, Rating };
