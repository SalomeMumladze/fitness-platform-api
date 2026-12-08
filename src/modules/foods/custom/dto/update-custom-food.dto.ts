import { PartialType } from '@nestjs/swagger';

import { CreateCustomFoodDto } from './create-custom-food.dto';

export class UpdateCustomFoodDto extends PartialType(CreateCustomFoodDto) {}
