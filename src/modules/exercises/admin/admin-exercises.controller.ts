import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { Language } from 'src/generated/prisma/client';

import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { ExerciseManagementService } from '../management/exercise-management.service';

import { CreateExerciseDto } from '../management/dto/create-exercise.dto';
import { UpdateExerciseDto } from '../management/dto/update-exercise.dto';
import { UpdateExerciseVisibilityDto } from '../dto/update-exercise-visibility.dto';

import type {
  ExerciseActor,
  ExerciseManagementOptions,
} from '../types/exercise-management.types';

@ApiTags('Admin Exercises')
@ApiBearerAuth()
@Controller('exercises/admin')
export class AdminExercisesController {
  constructor(private readonly exerciseService: ExerciseManagementService) {}

  private getOptions(actor: ExerciseActor): ExerciseManagementOptions {
    return {
      actor,
      scope: 'SYSTEM',
    };
  }

  @Post()
  create(@CurrentUser() actor: ExerciseActor, @Body() dto: CreateExerciseDto) {
    return this.exerciseService.create(this.getOptions(actor), dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() actor: ExerciseActor,
    @Param('id', ParseUUIDPipe) id: string,
    @Query(
      'language',
      new DefaultValuePipe(Language.KA),
      new ParseEnumPipe(Language),
    )
    language: Language,
    @Body() dto: UpdateExerciseDto,
  ) {
    return this.exerciseService.update(
      this.getOptions(actor),
      id,
      dto,
      language,
    );
  }

  @Patch(':id/visibility')
  updateVisibility(
    @CurrentUser() actor: ExerciseActor,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateExerciseVisibilityDto,
  ) {
    return this.exerciseService.updateVisibility(
      this.getOptions(actor),
      id,
      dto.isActive,
    );
  }

  @Delete(':id')
  remove(
    @CurrentUser() actor: ExerciseActor,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.exerciseService.remove(this.getOptions(actor), id);
  }
}
