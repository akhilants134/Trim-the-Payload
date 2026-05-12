import express from 'express';
import cors from 'cors';
import compression from 'compression';
import { prisma } from './prisma.config';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
// Enable gzip compression for responses (add before routes)
app.use(compression());

// OPTIMIZED ENDPOINT: Efficient data fetching with pagination and trimmed payload
app.get('/api/orders', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    // Single query with nested `select` to avoid N+1 and return only needed fields
    const [total, orders] = await Promise.all([
      prisma.order.count(),
      prisma.order.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          total: true,
          status: true,
          createdAt: true,
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true }
          },
          items: {
            select: {
              id: true,
              productId: true,
              quantity: true,
              price: true,
              product: {
                select: { id: true, name: true, image: true, category: { select: { name: true } } }
              }
            }
          }
        }
      })
    ]);

    const processedData = orders.map((order: any) => ({
      ...order,
      _metadata: { processedAt: new Date().toISOString() }
    }));

    const totalPages = Math.ceil(total / limit);

    // Backwards-compatible response: if client requested pagination params, return { data, meta }
    // Otherwise return the raw array (legacy frontend expects an array)
    if (req.query.page || req.query.limit) {
      return res.json({
        data: processedData,
        meta: {
          total,
          totalPages,
          currentPage: page,
          perPage: limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      });
    }

    return res.json(processedData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// BROKEN endpoint for baseline measurement (simulates original N+1, no select, blocking loop)
app.get('/api/orders-broken', async (req, res) => {
  try {
    // Fetch all orders (no pagination)
    const baseOrders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });

    const ordersWithDetails: any[] = [];
    for (const order of baseOrders) {
      const user = await prisma.user.findUnique({ where: { id: order.userId } });
      const items = await prisma.orderItem.findMany({ where: { orderId: order.id }, include: { product: true } });
      ordersWithDetails.push({ ...order, user, items });
    }

    // Blocking synchronous work to simulate heavy processing
    const processed = ordersWithDetails.map(order => {
      const start = Date.now();
      while (Date.now() - start < 1) { /* block 1ms per order */ }
      return { ...order, _metadata: { processedAt: new Date().toISOString() } };
    });

    res.json(processed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch orders (broken)' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', server: 'fixed' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
