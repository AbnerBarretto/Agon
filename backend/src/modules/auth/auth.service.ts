import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  Logger
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService, UserEntity } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { DatabaseService } from '../../database/database.service';

const BCRYPT_SALT_ROUNDS = 12;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly databaseService: DatabaseService
  ) {}

  async register(dto: RegisterDto) {
    const cleanEmail = dto.email.trim().toLowerCase();

    // 1. Verifica se já existe local ou remotamente
    const existing = await this.usersService.findByEmail(cleanEmail);
    if (existing) {
      throw new ConflictException('Já existe uma conta cadastrada com este e-mail.');
    }

    // 2. Criptografa senha com bcrypt (12 rounds)
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    let userId = 'usr_' + Date.now();

    // 3. Opcional: Registrar no Supabase Auth se configurado
    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: cleanEmail,
          password: dto.password,
          options: {
            data: { name: dto.name.trim() }
          }
        });

        if (!authError && authData.user?.id) {
          userId = authData.user.id;
        }
      } catch (err) {
        this.logger.warn(`Falha na chamada Supabase Auth, prosseguindo com ID gerado: ${err}`);
      }
    }

    // 4. Cria perfil seguro do atleta
    const now = new Date();
    const newUser: UserEntity = {
      id: userId,
      email: cleanEmail,
      name: dto.name.trim(),
      password_hash: passwordHash,
      current_streak_days: 0,
      highest_streak_days: 0,
      misses_this_week: 0,
      current_week_number: 38,
      current_year: now.getFullYear(),
      created_at: now.toISOString()
    };

    const savedUser = await this.usersService.createProfile(newUser);

    // 5. Emite token JWT seguro
    const token = this.generateToken(savedUser);

    return {
      token,
      user: this.usersService.toResponseDto(savedUser)
    };
  }

  async login(dto: LoginDto) {
    const cleanEmail = dto.email.trim().toLowerCase();

    // Tentar autenticação direta no Supabase Auth se ativo
    const supabase = this.databaseService.getClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: dto.password
        });

        if (!error && data.user) {
          let user = await this.usersService.findById(data.user.id);
          if (!user) {
            user = {
              id: data.user.id,
              email: cleanEmail,
              name: data.user.user_metadata?.name || cleanEmail.split('@')[0],
              current_streak_days: 0,
              highest_streak_days: 0,
              misses_this_week: 0,
              created_at: new Date().toISOString()
            };
            await this.usersService.createProfile(user);
          }
          const token = this.generateToken(user);
          return {
            token,
            user: this.usersService.toResponseDto(user)
          };
        }
      } catch {
        // Fallback para autenticação local
      }
    }

    // Validação local via bcrypt
    const user = await this.usersService.findByEmail(cleanEmail);
    if (!user || !user.password_hash) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordMatches) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }

    const token = this.generateToken(user);
    return {
      token,
      user: this.usersService.toResponseDto(user)
    };
  }

  private generateToken(user: UserEntity): string {
    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name
    };
    return this.jwtService.sign(payload);
  }
}
