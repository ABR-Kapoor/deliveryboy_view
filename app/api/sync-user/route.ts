import { NextResponse } from 'next/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import sql from '@/lib/db';

export async function GET() {
    try {
        const { getUser, isAuthenticated } = getKindeServerSession();

        if (!(await isAuthenticated())) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const kindeUser = await getUser();

        if (!kindeUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const [existingUser] = await sql`SELECT * FROM users WHERE auth_id = ${kindeUser.id}`;

        if (existingUser) {
            if (existingUser.role !== 'delivery_boy') {
                console.log(`User ${existingUser.email} exists as ${existingUser.role}, converting to delivery_boy for demo...`);
                await sql`UPDATE users SET role = 'delivery_boy' WHERE uid = ${existingUser.uid}`;
                existingUser.role = 'delivery_boy';
            }

            const [agentProfile] = await sql`SELECT id FROM delivery_agents WHERE uid = ${existingUser.uid}`;

            if (!agentProfile) {
                console.log('Creating delivery agent profile for existing user...');
                await sql`
                    INSERT INTO delivery_agents (uid, name, email, is_active, profile_image_url, is_available)
                    VALUES (${existingUser.uid}, ${existingUser.name}, ${existingUser.email}, true, ${kindeUser.picture || null}, true)
                `;
            }

            await sql`UPDATE users SET last_login = ${new Date().toISOString()} WHERE uid = ${existingUser.uid}`;

            return NextResponse.json({ user: existingUser });
        } else {
            console.log('User not found in DB, creating new Delivery Agent account...', kindeUser.email);

            const [newUser] = await sql`
                INSERT INTO users (auth_id, email, name, role, is_active, is_verified, updated_at)
                VALUES (${kindeUser.id}, ${kindeUser.email}, ${`${kindeUser.given_name} ${kindeUser.family_name}`.trim()}, 'delivery_boy', true, true, ${new Date().toISOString()})
                RETURNING *
            `;

            try {
                await sql`
                    INSERT INTO delivery_agents (uid, name, email, is_active, profile_image_url, is_available)
                    VALUES (${newUser.uid}, ${newUser.name}, ${newUser.email}, true, ${kindeUser.picture || null}, true)
                `;
            } catch (createAgentError) {
                console.error('Error creating agent profile:', createAgentError);
                return NextResponse.json({ error: 'Failed to create agent profile' }, { status: 500 });
            }

            return NextResponse.json({ user: newUser });
        }

    } catch (error) {
        console.error('Sync error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
