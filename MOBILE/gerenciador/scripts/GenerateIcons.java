import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.nio.file.Path;
import javax.imageio.ImageIO;

/**
 * Gera os ícones do app a partir da logo Neide.jpg do FRONT.
 */
public class GenerateIcons {
    private static final int SIZE = 1024;
    private static final Color FALLBACK_ORANGE = new Color(0xF6, 0x77, 0x04);

    public static void main(String[] args) throws Exception {
        Path repoRoot = Path.of(args.length > 0 ? args[0] : "../..").toAbsolutePath().normalize();
        Path logoPath = repoRoot.resolve("FRONT/gerenciador/public/Neide.jpg");
        Path assets = repoRoot.resolve("MOBILE/gerenciador/assets");

        BufferedImage logo = ImageIO.read(logoPath.toFile());
        if (logo == null) {
            throw new IllegalStateException("Não foi possível ler a logo: " + logoPath);
        }

        Color orange = sampleBackground(logo);
        System.out.printf("Logo %dx%d, laranja #%02X%02X%02X%n",
                logo.getWidth(), logo.getHeight(), orange.getRed(), orange.getGreen(), orange.getBlue());

        writePng(compose(logo, orange, 0.88, false), assets.resolve("icon.png"));
        writePng(compose(logo, orange, 0.62, false), assets.resolve("android-icon-foreground.png"));
        writePng(solid(orange), assets.resolve("android-icon-background.png"));
        writePng(monochrome(logo), assets.resolve("android-icon-monochrome.png"));
        writePng(compose(logo, orange, 0.78, false), assets.resolve("splash-icon.png"));
        writePng(scale(compose(logo, orange, 0.88, false), 192), assets.resolve("favicon.png"));

        System.out.println("Ícones gerados em " + assets);
    }

    private static Color sampleBackground(BufferedImage image) {
        int rgb = image.getRGB(Math.min(8, image.getWidth() - 1), Math.min(8, image.getHeight() - 1));
        return new Color(rgb, true);
    }

    private static BufferedImage solid(Color color) {
        BufferedImage canvas = new BufferedImage(SIZE, SIZE, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = canvas.createGraphics();
        g.setColor(color);
        g.fillRect(0, 0, SIZE, SIZE);
        g.dispose();
        return canvas;
    }

    private static BufferedImage compose(BufferedImage logo, Color background, double widthRatio, boolean transparent) {
        BufferedImage canvas = new BufferedImage(SIZE, SIZE, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = canvas.createGraphics();
        applyQuality(g);
        if (!transparent) {
            g.setColor(background);
            g.fillRect(0, 0, SIZE, SIZE);
        }

        int targetWidth = (int) Math.round(SIZE * widthRatio);
        int targetHeight = (int) Math.round(targetWidth * (logo.getHeight() / (double) logo.getWidth()));
        if (targetHeight > SIZE * 0.92) {
            targetHeight = (int) Math.round(SIZE * 0.92);
            targetWidth = (int) Math.round(targetHeight * (logo.getWidth() / (double) logo.getHeight()));
        }

        int x = (SIZE - targetWidth) / 2;
        int y = (SIZE - targetHeight) / 2;
        g.drawImage(logo, x, y, targetWidth, targetHeight, null);
        g.dispose();
        return canvas;
    }

    private static BufferedImage monochrome(BufferedImage logo) {
        BufferedImage placed = compose(logo, Color.BLACK, 0.62, true);
        BufferedImage result = new BufferedImage(SIZE, SIZE, BufferedImage.TYPE_INT_ARGB);

        for (int y = 0; y < SIZE; y++) {
            for (int x = 0; x < SIZE; x++) {
                int argb = placed.getRGB(x, y);
                int a = (argb >>> 24) & 0xFF;
                if (a == 0) {
                    result.setRGB(x, y, 0);
                    continue;
                }
                int r = (argb >> 16) & 0xFF;
                int g = (argb >> 8) & 0xFF;
                int b = argb & 0xFF;
                boolean orange = r > 180 && g > 70 && g < 180 && b < 80;
                if (orange) {
                    result.setRGB(x, y, 0);
                } else {
                    result.setRGB(x, y, 0xFFFFFFFF);
                }
            }
        }
        return result;
    }

    private static BufferedImage scale(BufferedImage source, int size) {
        BufferedImage out = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = out.createGraphics();
        applyQuality(g);
        g.drawImage(source, 0, 0, size, size, null);
        g.dispose();
        return out;
    }

    private static void applyQuality(Graphics2D g) {
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
    }

    private static void writePng(BufferedImage image, Path dest) throws Exception {
        ImageIO.write(image, "png", dest.toFile());
        System.out.println("  " + dest.getFileName());
    }
}
