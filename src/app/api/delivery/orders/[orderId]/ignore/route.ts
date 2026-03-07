
import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';

export async function POST(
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

        const agentId = agent.id;

        if (!orderId) {
            return NextResponse.json({ error: 'Order ID required' }, { status: 400 });
        }

        // Insert into ignored_orders (using ON CONFLICT DO NOTHING for upsert-like behavior)
        await sql`
            INSERT INTO ignored_orders (order_id, delivery_boy_id)
            VALUES (${orderId}, ${agentId})
            ON CONFLICT (order_id, delivery_boy_id) DO NOTHING
        `;

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error('Ignore order error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
