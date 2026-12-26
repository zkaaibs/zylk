import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { createEmbed, successEmbed, infoEmbed, warningEmbed } from '../../utils/embeds.js';
import { logger } from '../../utils/logger.js';
import { getColor } from '../../config/bot.js';

import { InteractionHelper } from '../../utils/interactionHelper.js';
import { replyUserError, ErrorTypes } from '../../utils/errorHandler.js';
export default {
    data: new SlashCommandBuilder()
        .setName('hexcolor')
        .setDescription('Genera un color hex al azar con vista previa')
        .addStringOption(option =>
            option.setName('color')
                .setDescription('Color hex concreto (p. ej., #FF5733 o FF5733)')
                .setRequired(false)),

    async execute(interaction) {
        await InteractionHelper.safeExecute(
            interaction,
            async () => {
                let hexColor = interaction.options.getString('color');
                let isRandom = false;

                if (!hexColor) {
                    isRandom = true;
                    hexColor = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
                } else {
                    hexColor = hexColor.replace('#', '');
                    if (!/^[0-9A-Fa-f]{3,6}$/.test(hexColor)) {
                        return await replyUserError(interaction, { type: ErrorTypes.VALIDATION, message: 'Indica un código hex válido.\n\n**Formatos:**\n• `#FF5733` (con #)\n• `FF5733` (sin #)\n• `F57` (abreviado)\n\n**No válido:** `#GG5733` (G no es un dígito hex)' });
                    }

                    if (hexColor.length === 3) {
                        hexColor = hexColor.split('').map(c => c + c).join('');
                    }

                    hexColor = '#' + hexColor.toUpperCase();
                }

                const r = parseInt(hexColor.slice(1, 3), 16);
                const g = parseInt(hexColor.slice(3, 5), 16);
                const b = parseInt(hexColor.slice(5, 7), 16);

                const brightness = (r * 299 + g * 587 + b * 114) / 1000;
                const textColor = brightness > 128 ? '#000000' : '#FFFFFF';

                const colorPreviewUrl = `https://dummyimage.com/200x100/${hexColor.replace('#', '')}/${textColor.replace('#', '')}?text=${encodeURIComponent(hexColor)}`;

                const colorName = getColorName(hexColor);

                const embed = successEmbed(
                    '🎨 Información del color',
                    `**Hex:** \`${hexColor}\`
` +
                    `**RGB:** \`rgb(${r}, ${g}, ${b})\`
` +
                    `**HSL:** \`${rgbToHsl(r, g, b)}\`
` +
                    `**Nombre:** ${colorName || 'Color personalizado'}`
                )
                    .setColor(hexColor)
                    .setImage(colorPreviewUrl);

                if (isRandom) {
                    embed.setFooter({ text: 'Color generado al azar' });
                }

                await InteractionHelper.safeEditReply(interaction, { embeds: [embed] });
            },
            'No se pudo generar la información del color. Inténtalo de nuevo.',
            {
                autoDefer: true,
                deferOptions: { flags: MessageFlags.Ephemeral }
            }
        );
    },
};

function rgbToHsl(r, g, b) {
    r /= 255, g /= 255, b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
h = s = 0;
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }

    return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function getColorName(hex) {
    const colors = {
        '#FF0000': 'Rojo',
        '#00FF00': 'Verde',
        '#0000FF': 'Azul',
        '#FFFF00': 'Amarillo',
        '#FF00FF': 'Magenta',
        '#00FFFF': 'Cian',
        '#000000': 'Negro',
        '#FFFFFF': 'Blanco',
        '#808080': 'Gris',
        '#FFA500': 'Naranja',
        '#800080': 'Morado',
        '#A52A2A': 'Marrón',
        '#FFC0CB': 'Rosa',
        '#008000': 'Verde oscuro',
        '#000080': 'Azul marino',
        '#FFD700': 'Dorado',
        '#C0C0C0': 'Plata',
        '#FF6347': 'Tomate',
        '#40E0D0': 'Turquesa',
        '#E6E6FA': 'Lavanda'
    };
    
    if (colors[hex.toUpperCase()]) {
        return colors[hex.toUpperCase()];
    }
    
    const hexValue = parseInt(hex.replace('#', ''), 16);
    let closestColor = '';
    let minDistance = Infinity;
    
    for (const [colorHex, name] of Object.entries(colors)) {
        const colorValue = parseInt(colorHex.replace('#', ''), 16);
        const distance = Math.abs(hexValue - colorValue);
        
        if (distance < minDistance) {
            minDistance = distance;
            closestColor = name;
        }
    }
    
    return minDistance < 1000000 ? `Parecido a ${closestColor}` : null;
}