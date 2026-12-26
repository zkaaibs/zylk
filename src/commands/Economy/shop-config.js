import { SlashCommandBuilder } from 'discord.js';
import shopConfigSetrole from './modules/shop_config_setrole.js';

export default {
    slashOnly: true,
    data: new SlashCommandBuilder()
        .setName('shop-config')
        .setDescription('Configura la tienda. (Requiere Gestionar servidor)')
        .addSubcommand(subcommand =>
            subcommand
                .setName('setrole')
                .setDescription('Define el rol que se da al comprar el artículo Rol premium.')
                .addRoleOption(option =>
                    option
                        .setName('role')
                        .setDescription('El rol que se dará con la compra premium.')
                        .setRequired(true),
                ),
        ),

    async execute(interaction, config, client) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'setrole') {
            return shopConfigSetrole.execute(interaction, config, client);
        }
    },
};
