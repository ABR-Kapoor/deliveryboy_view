
import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ orderId: string }> }
) {
    const { orderId } = await params;
    try {
        const { getUser } = getKindeServerSession();
        const user = await getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const [agent] = await sql`
            SELECT id FROM delivery_agents WHERE auth_id = ${user.id}
        `;

        if (!agent) {
            return NextResponse.json({ error: 'Agent profile not found' }, { status: 403 });
        }

        if (!orderId) {
            return NextResponse.json({ error: 'Order ID required' }, { status: 400 });
        }

        const [order] = await sql`
            SELECT 
                id,
                total_amount,
                shipping_address,
                status,
                created_at
            FROM orders
            WHERE id = ${orderId}
        `;

        if (!order) {
            return NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }

        // Fetch order items separately
        const items = await sql`
            SELECT 
                id,
                medicine_id,
                quantity,
                price_at_purchase as price
            FROM order_items
            WHERE order_id = ${orderId}
        `;

        // Address mapping
        let addressStr = 'No address provided';
        if (order.shipping_address) {
            if (typeof order.shipping_address === 'string') {
                addressStr = order.shipping_address;
            } else if (typeof order.shipping_address === 'object') {
                const { street, city, state, zip, address_line1 } = order.shipping_address;
                const parts = [street || address_line1, city, state, zip].filter(Boolean);
                if (parts.length > 0) addressStr = parts.join(', ');
                else addressStr = JSON.stringify(order.shipping_address);
            }
        }

        // Calculate total quantity
        const total_items = items.reduce((sum: number, item: any) => sum + item.quantity, 0);

        return NextResponse.json({
            order: {
                ...order,
                order_items: items,
                total_price: order.total_amount,
                delivery_address: addressStr,
                total_items
            }
        });

    } catch (error: any) {
        console.error('Fetch order detail error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
