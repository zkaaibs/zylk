import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags } from 'discord.js';
import { createEmbed, successEmbed, infoEmbed } from '../../utils/embeds.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import {
  getCountingGameConfig,
  activateCountingGame,
  disableCountingGame,
  resetCountingGame,
  buildCountingLeaderboard,
  getCountingSystemChoices,
  getCountingSystemLabel,
  getExpectedCountValue,
} from '../../services/countingGameService.js';
import { logger } from '../../utils/logger.js';

import { replyUserError, ErrorTypes } from '../../utils/errorHandler.js';
export default {
  data: new SlashCommandBuilder()
    .setName('count')
    .setDescription('Gestiona el juego de contar del servidor')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((subcommand) =>
      subcommand
        .setName('setup')
        .setDescription('Inicia un juego de contar en un canal de texto')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Canal donde se contará')
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText),
        )
        .addStringOption((option) =>
          option
            .setName('system')
            .setDescription('Sistema de numeración')
            .setRequired(true)
            .addChoices(...getCountingSystemChoices()),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName('disable').setDescription('Desactiva el juego de contar en este servidor'),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName('status').setDescription('Ver el estado del juego de contar'),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('reset')
        .setDescription('Reinicia la secuencia actual')
        .addIntegerOption((option) =>
          option
            .setName('start')
            .setDescription('Número desde el que empezar tras reiniciar')
            .setMinValue(1),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand.setName('leaderboard').setDescription('Muestra la clasificación del juego de contar'),
    ),
  category: 'Fun',

  async execute(interaction) {
    try {
      const deferSuccess = await InteractionHelper.safeDefer(interaction, { flags: MessageFlags.Ephemeral });
      if (!deferSuccess) {
        logger.warn('Count command defer failed', { userId: interaction.user.id, guildId: interaction.guildId });
        return;
      }

      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
        return await replyUserError(interaction, { type: ErrorTypes.PERMISSION, message: 'Necesitas el permiso **Gestionar servidor** para usar este comando.' });
      }

      const guildId = interaction.guildId;
      const subcommand = interaction.options.getSubcommand();
      const config = await getCountingGameConfig(interaction.client, guildId);

      if (subcommand === 'setup') {
        const channel = interaction.options.getChannel('channel');
        const system = interaction.options.getString('system');
        if (!channel || channel.type !== ChannelType.GuildText) {
          return await replyUserError(interaction, { type: ErrorTypes.VALIDATION, message: 'Elige un canal de texto para el juego de contar.' });
        }

        if (config.enabled && config.channelId && config.channelId !== channel.id) {
          return await replyUserError(interaction, { type: ErrorTypes.UNKNOWN, message: `Este servidor ya tiene un canal de contar activo: <#${config.channelId}>. Desactiva primero el juego actual o usa ese canal.` });
        }

        await activateCountingGame(interaction.client, guildId, channel.id, system);
        return await InteractionHelper.safeEditReply(interaction, {
          embeds: [
            successEmbed(
              'Juego de contar activado',
              `El juego de contar está activo en ${channel} con el sistema **${getCountingSystemLabel(system)}**. Hay que contar desde **1** y nadie puede poner dos números seguidos.`,
            ),
          ],
        });
      }

      if (subcommand === 'disable') {
        if (!config.enabled) {
          return await InteractionHelper.safeEditReply(interaction, {
            embeds: [infoEmbed('Juego de contar desactivado', 'El juego de contar ya está desactivado en este servidor.')],
          });
        }

        await disableCountingGame(interaction.client, guildId);
        return await InteractionHelper.safeEditReply(interaction, {
          embeds: [successEmbed('Juego de contar desactivado', 'El juego de contar se ha desactivado.')],
        });
      }

      if (subcommand === 'status') {
        const fields = [
          { name: 'Activado', value: config.enabled ? 'Sí' : 'No', inline: true },
          { name: 'Canal', value: config.channelId ? `<#${config.channelId}>` : 'Sin configurar', inline: true },
          { name: 'Sistema', value: getCountingSystemLabel(config.system), inline: true },
          { name: 'Siguiente número', value: getExpectedCountValue(config), inline: true },
          { name: 'Racha actual', value: `${config.currentStreak}`, inline: true },
          { name: 'Mejor racha', value: `${config.bestStreak || 0}`, inline: true },
          { name: 'Último en contar', value: config.lastUserId ? `<@${config.lastUserId}>` : 'Ninguno', inline: true },
        ];

        return await InteractionHelper.safeEditReply(interaction, {
          embeds: [
            createEmbed({
              title: 'Estado del juego de contar',
              description: 'Resumen del juego de contar configurado.',
              fields,
              color: 'primary',
            }),
          ],
        });
      }

      if (subcommand === 'reset') {
        if (!config.enabled) {
          return await replyUserError(interaction, { type: ErrorTypes.UNKNOWN, message: 'Activa primero el juego con `/count setup`.' });
        }

        const startNumber = interaction.options.getInteger('start') || 1;
        await resetCountingGame(interaction.client, guildId, startNumber);

        return await InteractionHelper.safeEditReply(interaction, {
          embeds: [
            successEmbed(
              'Juego de contar reiniciado',
              `La secuencia se ha reiniciado. Empieza de nuevo con **${startNumber}** en <#${config.channelId}>.`,
            ),
          ],
        });
      }

      if (subcommand === 'leaderboard') {
        const leaderboard = buildCountingLeaderboard(config, interaction.guild);

        return await InteractionHelper.safeEditReply(interaction, {
          embeds: [
            createEmbed({
              title: 'Clasificación del juego de contar',
              description: leaderboard.length > 0 ? leaderboard.join('\n') : 'Todavía no hay números registrados.',
              color: 'primary',
            }),
          ],
        });
      }

      return await replyUserError(interaction, { type: ErrorTypes.VALIDATION, message: 'Elige una acción válida del juego de contar.' });
    } catch (error) {
      logger.error('Count command error:', error);
      return await replyUserError(interaction, { type: ErrorTypes.UNKNOWN, message: 'Algo salió mal al gestionar el juego de contar.' });
    }
  },
};
