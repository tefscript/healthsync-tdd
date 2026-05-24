import { Router } from 'express';
import * as userController from './user.controller.js';
import { requireAuth, requireAdmin, requireGuest } from '../../middleware/auth.js';

const router = Router();

router.get('/register', requireGuest, userController.showRegister);
router.post('/register', requireGuest, userController.register);

router.get('/login', requireGuest, userController.showLogin);
router.post('/login', requireGuest, userController.login);

router.post('/logout', requireAuth, userController.logout);

router.get('/profile', requireAuth, userController.showProfile);
router.post('/profile', requireAuth, userController.updateProfile);
router.post('/profile/password', requireAuth, userController.updatePassword);

router.get('/admin/users', requireAuth, requireAdmin, userController.listUsers);
router.post('/admin/users/:id/status', requireAuth, requireAdmin, userController.setStatus);

export default router;
