import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { CustomExercisesService } from './dto/custom-exercises.service';

import { CreateCustomExerciseDto } from './dto/create-custom-exercise.dto';
import { UpdateCustomExerciseDto } from './dto/update-custom-exercise.dto';

@ApiTags('Custom Exercises')
@ApiBearerAuth()
@Controller('exercises/custom')
export class CustomExercisesController {
  constructor(
    private readonly customExercisesService: CustomExercisesService,
  ) {}

  @Post()
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCustomExerciseDto,
  ) {
    return this.customExercisesService.create(userId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCustomExerciseDto,
  ) {
    return this.customExercisesService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.customExercisesService.remove(userId, id);
  }
}
