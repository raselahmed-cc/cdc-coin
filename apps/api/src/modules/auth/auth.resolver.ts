import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuthService } from './auth.service';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Query(() => String, { name: 'authHealth' })
  authHealth(): string {
    return this.authService.getStatus();
  }

  @Mutation(() => String)
  async login(@Args('email') email: string, @Args('password') password: string): Promise<string> {
    const tokens = await this.authService.loginWithEmail(email, password);
    return JSON.stringify(tokens);
  }

  @Mutation(() => String)
  async refresh(@Args('refreshToken') refreshToken: string): Promise<string> {
    const tokens = await this.authService.refreshToken(refreshToken);
    return JSON.stringify(tokens);
  }
}
