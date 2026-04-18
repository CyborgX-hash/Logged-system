import { Router } from 'express';
import { WalletController } from '../controllers/WalletController';
import { EventController } from '../controllers/EventController';
import { SystemController } from '../controllers/SystemController';
import { WalletProjectionService } from '../services/WalletProjectionService';

const router = Router();

// Wallet Routes
router.post('/wallets/create', WalletController.createWallet);
router.post('/wallets/:id/deposit', WalletController.deposit);
router.post('/wallets/:id/withdraw', WalletController.withdraw);
router.get('/wallets/:id', WalletController.getWallet);
router.get('/wallets', async (req, res) => {
  const wallets = await WalletProjectionService.getAllProjections();
  res.json({ success: true, data: wallets });
});

// Event Routes
router.get('/events/:walletId', EventController.getEvents);
// router.get('/events', EventController.getAllEvents); // Can be added for global view

// System & Demo Routes
router.post('/simulate-crash/read-model', SystemController.wipeReadModel);
router.post('/simulate-crash/cache', SystemController.wipeCache);
router.post('/simulate-crash/full-derived-state', SystemController.wipeFullDerivedState);
router.post('/demo/reset', SystemController.resetAll);
router.get('/demo/health', SystemController.getHealth);

// Recovery & Snapshots
router.post('/recovery/:walletId', SystemController.recoverWallet);
router.post('/snapshots/:walletId', SystemController.createSnapshot);
router.get('/snapshots/:walletId', SystemController.getSnapshot);

export default router;
