/* eslint-disable no-console */

import { NextRequest, NextResponse } from 'next/server';

import { getAuthInfoFromCookie } from '@/lib/auth';
import { getConfig } from '@/lib/config';
import { getStorage } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const authInfo = getAuthInfoFromCookie(request);
  if (!authInfo?.username || authInfo.username !== process.env.USERNAME) {
    return NextResponse.json({ error: '无权查看用户监控' }, { status: 403 });
  }

  try {
    const storage = getStorage();
    if (!storage) {
      return NextResponse.json(
        { error: '当前存储方式不支持用户监控' },
        { status: 400 }
      );
    }

    const config = await getConfig();
    const registeredUsers = await storage.getAllUsers();
    const userNames = Array.from(
      new Set([
        ...registeredUsers,
        ...config.UserConfig.Users.map((user) => user.username),
      ])
    ).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    const selectedUser = new URL(request.url).searchParams.get('user');

    if (!selectedUser) {
      return NextResponse.json(
        {
          users: userNames.map((username) => ({
            username,
            role:
              config.UserConfig.Users.find((user) => user.username === username)
                ?.role || 'user',
          })),
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (!userNames.includes(selectedUser)) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    const [favorites, playRecords] = await Promise.all([
      storage.getAllFavorites(selectedUser),
      storage.getAllPlayRecords(selectedUser),
    ]);

    return NextResponse.json(
      { username: selectedUser, favorites, playRecords },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('读取用户监控数据失败:', error);
    return NextResponse.json(
      { error: '读取用户数据失败，请稍后重试' },
      { status: 500 }
    );
  }
}
