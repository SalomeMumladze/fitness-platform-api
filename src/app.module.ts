import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { OnboardingModule } from './modules/onboarding/onboarding.module';
import { ExercisesModule } from './modules/exercises/exercises.module';
import { ProfileModule } from './modules/profile/profile.module';
import { FoodsModule } from './modules/foods/foods.module';
import { StorageModule } from './modules/storage/storage.module';
import { WorkoutsModule } from './modules/workouts/workouts.module';
import { PlannerModule } from './modules/planner/planner.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: '.env',
    }),

    PrismaModule,
    UsersModule,
    AuthModule,
    OnboardingModule,
    ExercisesModule,
    ProfileModule,
    FoodsModule,
    StorageModule,
    WorkoutsModule,
    PlannerModule,
    NotificationsModule,
    ScheduleModule.forRoot(),
  ],

  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
