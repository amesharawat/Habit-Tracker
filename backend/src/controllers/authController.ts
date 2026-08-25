import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db';
import { registerSchema, loginSchema, updateTimezoneSchema } from '../validators/schemas';
import { AuthenticatedRequest } from '../middleware/auth';

function generateToken(userId: string): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as any;

  return jwt.sign({ userId }, secret, { expiresIn });
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: parseResult.error.issues[0]?.message || 'Validation failed',
      });
      return;
    }

    const { email, password, timezone } = parseResult.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        error: 'An account with this email address already exists.',
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        timezone,
      },
      select: {
        id: true,
        email: true,
        timezone: true,
        createdAt: true,
      },
    });

    const token = generateToken(user.id);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: { user, token },
    });
  } catch (error: any) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: 'An unexpected error occurred during registration.',
    });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: parseResult.error.issues[0]?.message || 'Validation failed',
      });
      return;
    }

    const { email, password } = parseResult.data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
      return;
    }

    const token = generateToken(user.id);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        user: {
          id: user.id,
          email: user.email,
          timezone: user.timezone,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'An unexpected error occurred during login.',
    });
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: 'Unauthorized.' });
      return;
    }

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error: any) {
    console.error('getMe error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user profile.',
    });
  }
}

export async function updateTimezone(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const user = req.user!;
    const parseResult = updateTimezoneSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: parseResult.error.issues[0]?.message || 'Validation failed',
      });
      return;
    }

    const { timezone } = parseResult.data;

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { timezone },
      select: {
        id: true,
        email: true,
        timezone: true,
        updatedAt: true,
      },
    });

    res.status(200).json({
      success: true,
      message: `Timezone updated to ${timezone}.`,
      data: { user: updatedUser },
    });
  } catch (error: any) {
    console.error('updateTimezone error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update timezone.',
    });
  }
}