import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { successEmbed } from '../../utils/embeds.js';
import { logger } from '../../utils/logger.js';
import { TitanBotError, ErrorTypes } from '../../utils/errorHandler.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import { ModerationService } from '../../services/moderation/moderationService.js';

const durationChoices = [
    { name: "5 minutos", value: 5 },
    { name: "10 minutos", value: 10 },
    { name: "30 minutos", value: 30 },
    { name: "1 hora", value: 60 },
    { name: "6 horas", value: 360 },
    { name: "1 día", value: 1440 },
    { name: "1 semana", value: 10080 },
];

export default {
    data: new SlashCommandBuilder()
        .setName("timeout")
        .setDescription("Aísla a un usuario durante un tiempo.")
        .addUserOption((option) =>
            option
                .setName("target")
                .setDescription("Usuario a aislar")
                .setRequired(true),
        )
        .addIntegerOption(
            (option) =>
                option
                    .setName("duration")
                    .setDescription("Duración del aislamiento")
                    .setRequired(true)
                    .addChoices(...durationChoices),
        )
        .addStringOption((option) =>
            option.setName("reason").setDescription("Motivo del aislamiento"),
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    category: "moderation",

    async execute(interaction, config, client) {
        const deferSuccess = await InteractionHelper.safeDefer(interaction);
        if (!deferSuccess) {
            logger.warn(`Timeout interaction defer failed`, {
                userId: interaction.user.id,
                guildId: interaction.guildId,
                commandName: 'timeout',
            });
            return;
        }

        const targetUser = interaction.options.getUser("target");
        const member = interaction.options.getMember("target");
        const durationMinutes = interaction.options.getInteger("duration");
        const reason = interaction.options.getString("reason") || "No se indicó motivo";

        if (!targetUser) {
            throw new TitanBotError(
                'Falta el usuario',
                ErrorTypes.USER_INPUT,
                'Debes indicar a quién aislar.',
                { subtype: 'invalid_user' },
            );
        }

        if (targetUser.id === interaction.user.id) {
            throw new TitanBotError(
                "No puedes aislarte",
                ErrorTypes.VALIDATION,
                "No puedes aislarte a ti mismo.",
            );
        }
        if (targetUser.id === client.user.id) {
            throw new TitanBotError(
                "No se puede aislar al bot",
                ErrorTypes.VALIDATION,
                "No puedes aislar al bot.",
            );
        }
        if (!member) {
            throw new TitanBotError(
                "Usuario no encontrado",
                ErrorTypes.USER_INPUT,
                "Ese usuario no está en este servidor.",
            );
        }

        const durationMs = durationMinutes * 60 * 1000;
        const result = await ModerationService.timeoutUser({
            guild: interaction.guild,
            member,
            moderator: interaction.member,
            durationMs,
            reason,
        });

        const durationDisplay =
            durationChoices.find((c) => c.value === durationMinutes)
                ?.name || `${durationMinutes} minutos`;

        await InteractionHelper.safeEditReply(interaction, {
            embeds: [
                successEmbed(
                    `⏳ **Aislado** ${targetUser.tag} durante ${durationDisplay}.`,
                    `**Motivo:** ${reason}
**ID de caso:** #${result.caseId}`,
                ),
            ],
        });
    },
};
