"use strict";

const { DataTypes } = require("sequelize");

// Migracion inicial: fotografia EXACTA del schema que hasta ahora creaba sequelize.sync()
// en src/server.js. No mod nada en bases existentes; sirve como punto de partida para
// todas las migraciones futuras (ver backend/MIGRATIONS.md antes de tocar produccion).
module.exports = {
  async up(queryInterface) {
    // Orden de creacion respetando las dependencias entre tablas (foreign keys).
    await queryInterface.createTable("users", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      name: { type: DataTypes.STRING, allowNull: false },
      email: { type: DataTypes.STRING, allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING, allowNull: false },
      role: { type: DataTypes.ENUM("user", "admin"), defaultValue: "user" },
      avatarUrl: { type: DataTypes.STRING, allowNull: true },
      phone: { type: DataTypes.STRING, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable("packs", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      name: { type: DataTypes.STRING, allowNull: false },
      slug: { type: DataTypes.STRING, allowNull: false, unique: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      coverImageUrl: { type: DataTypes.STRING, allowNull: true },
      isPublished: { type: DataTypes.BOOLEAN, defaultValue: false },
      order: { type: DataTypes.INTEGER, defaultValue: 0 },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable("sub_packs", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      name: { type: DataTypes.STRING, allowNull: false },
      slug: { type: DataTypes.STRING, allowNull: false },
      level: { type: DataTypes.ENUM("inicial", "intermedio", "avanzado"), allowNull: false },
      daysPerWeek: { type: DataTypes.INTEGER, allowNull: false },
      price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      objective: { type: DataTypes.STRING, allowNull: true },
      isPublished: { type: DataTypes.BOOLEAN, defaultValue: false },
      order: { type: DataTypes.INTEGER, defaultValue: 0 },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      packId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "packs", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });

    await queryInterface.createTable("routines", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      title: { type: DataTypes.STRING, allowNull: false },
      videoUrl: { type: DataTypes.STRING, allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      durationMinutes: { type: DataTypes.INTEGER, allowNull: true },
      equipment: { type: DataTypes.STRING, allowNull: true },
      level: { type: DataTypes.STRING, allowNull: true },
      objective: { type: DataTypes.STRING, allowNull: true },
      categories: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true, defaultValue: [] },
      order: { type: DataTypes.INTEGER, defaultValue: 0 },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      subPackId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "sub_packs", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });

    await queryInterface.createTable("free_contents", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      title: { type: DataTypes.STRING, allowNull: false },
      category: { type: DataTypes.STRING, allowNull: false },
      videoUrl: { type: DataTypes.STRING, allowNull: true },
      thumbnailUrl: { type: DataTypes.STRING, allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      durationMinutes: { type: DataTypes.INTEGER, allowNull: true },
      isPublished: { type: DataTypes.BOOLEAN, defaultValue: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable("purchases", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      paymentMethod: { type: DataTypes.ENUM("mercado_pago", "transferencia"), allowNull: false },
      status: { type: DataTypes.ENUM("pendiente", "confirmado", "rechazado"), defaultValue: "pendiente" },
      transferProofUrl: { type: DataTypes.STRING, allowNull: true },
      confirmedAt: { type: DataTypes.DATE, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      subPackId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "sub_packs", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
    });

    await queryInterface.createTable("user_packs", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      activatedAt: { type: DataTypes.DATE, allowNull: true },
      active: { type: DataTypes.BOOLEAN, defaultValue: true },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      subPackId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "sub_packs", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      purchaseId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "purchases", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
    });
    // belongsToMany(User, SubPack) genera este unique en el through (lo hacia sync()).
    await queryInterface.addConstraint("user_packs", {
      fields: ["userId", "subPackId"],
      type: "unique",
      name: "user_packs_userId_subPackId_key",
    });

    await queryInterface.createTable("favorites", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      contentType: { type: DataTypes.ENUM("free_content", "routine"), allowNull: false },
      contentId: { type: DataTypes.UUID, allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });
    await queryInterface.addIndex("favorites", {
      fields: ["userId", "contentType", "contentId"],
      unique: true,
    });

    await queryInterface.createTable("checks", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      note: { type: DataTypes.STRING, allowNull: true },
      photoUrl: { type: DataTypes.STRING, allowNull: true },
      visibility: { type: DataTypes.ENUM("publico", "privado"), defaultValue: "privado" },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      routineId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "routines", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
    });

    await queryInterface.createTable("completed_workouts", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      completedAt: { type: DataTypes.DATE, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      routineId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "routines", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
    });

    await queryInterface.createTable("walks", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      status: { type: DataTypes.ENUM("en_curso", "pausada", "finalizada"), defaultValue: "en_curso" },
      steps: { type: DataTypes.INTEGER, defaultValue: 0 },
      distanceKm: { type: DataTypes.DECIMAL(6, 2), defaultValue: 0 },
      durationSeconds: { type: DataTypes.INTEGER, defaultValue: 0 },
      routeGeoJson: { type: DataTypes.JSONB, allowNull: true },
      startedAt: { type: DataTypes.DATE, allowNull: true },
      endedAt: { type: DataTypes.DATE, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });

    await queryInterface.createTable("personalized_requests", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      status: {
        type: DataTypes.ENUM("pendiente", "aprobado", "rechazado", "activo"),
        defaultValue: "pendiente",
      },
      formData: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      adminNotes: { type: DataTypes.TEXT, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });

    await queryInterface.createTable("notification_settings", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      nightBeforeReminder: { type: DataTypes.BOOLEAN, defaultValue: true },
      sameDayReminder: { type: DataTypes.BOOLEAN, defaultValue: true },
      reminderTime: { type: DataTypes.STRING, defaultValue: "08:00" },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });
  },

  async down(queryInterface) {
    // La migracion inicial se revierte dropeando todo el schema que esta migracion creo.
    await queryInterface.dropAllTables();
  },
};
