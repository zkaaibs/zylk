import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { createEmbed, errorEmbed, warningEmbed } from '../../utils/embeds.js';
import { getConfirmationButtons } from '../../utils/components.js';
import { logger } from '../../utils/logger.js';

import { InteractionHelper } from '../../utils/interactionHelper.js';
export default {
    slashOnly: true,
    data: new SlashCommandBuilder()
        .setName('wipedata')
        .setDescription('Borra todos tus datos del bot (irreversible)'),

    async execute(interaction, guildConfig, client) {
        const warningMessage = 
            `⚠️ **¡ESTA ACCIÓN ES IRREVERSIBLE!** ⚠️

` +
            `Se borrarán de forma permanente **TODOS** tus datos de este servidor, incluidos:
` +
            `• 💰 Saldo (cartera y banco)
` +
            `• 📊 Niveles y XP
` +
            `• 🎒 Inventario
` +
            `• 🛍️ Compras en la tienda
` +
            `• 🎂 Cumpleaños
` +
            `• 🔢 Datos de contadores
` +
            `• 📋 Cualquier otro dato personal

` +
            `**No se puede deshacer. ¿Seguro?**`;

        const embed = warningEmbed('Borrar todos los datos', warningMessage);

        const confirmButtons = getConfirmationButtons('wipedata');

        await InteractionHelper.safeReply(interaction, {
            embeds: [embed],
            components: [confirmButtons],
            flags: MessageFlags.Ephemeral
        });

        logger.info(`Wipedata command executed - confirmation prompt shown`, {
            userId: interaction.user.id,
            guildId: interaction.guildId
        });
    }
};