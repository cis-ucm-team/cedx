import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  SessionAuthGuard,
  SuperAdminGuard,
} from '../auth/auth.guards.js';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import type { ManagedRole } from './admin.types.js';
import {
  parseCreateUserInput,
  parseManagedRole,
  parseRoleFilter,
  parseUpdateUserInput,
} from './admin.validation.js';
import { AdminService } from './admin.service.js';

@Controller('api/admin/users')
@UseGuards(SessionAuthGuard, SuperAdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  listUsers(
    @Query('role') role?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listUsers(parseRoleFilter(role), search);
  }

  @Post()
  createUser(@Body() body: unknown) {
    return this.adminService.createUser(parseCreateUserInput(body));
  }

  @Patch(':role/:id')
  updateUser(
    @Param('role') role: string,
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const managedRole: ManagedRole = parseManagedRole(role);
    return this.adminService.updateUser(
      managedRole,
      id,
      parseUpdateUserInput(body, managedRole),
      request.user.id,
    );
  }

  @Delete(':role/:id')
  async deleteUser(
    @Param('role') role: string,
    @Param('id') id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    await this.adminService.deleteUser(parseManagedRole(role), id, request.user.id);
    return { success: true };
  }
}
