
import { NextRequest, NextResponse } from 'next/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import sql from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    try {
        const { getUser } = getKindeServerSession();
        const kindeUser = await getUser();

        if (!kindeUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Check if user already exists by auth_id
        const [existingUserByAuthId] = await sql`
            SELECT id, email, name, is_active
            FROM delivery_agents
            WHERE auth_id = ${kindeUser.id}
        `;

        if (existingUserByAuthId) {
            return NextResponse.json({
                success: true,
                user: existingUserByAuthId,
                message: 'User already synced'
            });
        }

        // Check if user exists by email (pre-created account)
        const [existingUserByEmail] = await sql`
            SELECT id, email, name, is_active, auth_id
            FROM delivery_agents
            WHERE email = ${kindeUser.email}
        `;

        if (existingUserByEmail) {
            if (existingUserByEmail.auth_id) {
                return NextResponse.json({
                    error: 'Email already linked to another account'
                }, { status: 409 });
            }

            // Link auth_id to existing user
            const [linkedUser] = await sql`
                UPDATE delivery_agents
                SET auth_id = ${kindeUser.id}
                WHERE id = ${existingUserByEmail.id}
                RETURNING *
            `;

            return NextResponse.json({
                success: true,
                user: linkedUser,
                message: 'Account linked successfully!'
            });
        }

        // Create new delivery agent
        const [newUser] = await sql`
            INSERT INTO delivery_agents (
                auth_id,
                email,
                name,
                is_active
            )
            VALUES (
                ${kindeUser.id},
                ${kindeUser.email || ''},
                ${`${kindeUser.given_name || ''} ${kindeUser.family_name || ''}`.trim() || kindeUser.email || 'User'},
                true
            )
            RETURNING *
        `;

        return NextResponse.json({
            success: true,
            user: newUser,
            message: 'Account created successfully'
        });

    } catch (error: any) {
        console.error('Sync error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
