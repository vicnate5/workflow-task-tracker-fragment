# Custom Fragment Collection

This module contains custom fragments for Liferay DXP that can be used in page building.

## Structure

```
custom-fragment-collection/
├── build.gradle              # Gradle build configuration
├── bnd.bnd                   # OSGi bundle configuration
└── src/main/resources/
    └── fragments/
        ├── collection.json   # Fragment collection metadata
        └── custom-hero-banner/
            ├── fragment.json # Fragment metadata
            ├── index.html    # HTML template
            ├── index.css     # CSS styles
            ├── index.js      # JavaScript functionality
            └── index.json    # Fragment configuration schema
```

## Fragments Included

### Custom Hero Banner

A responsive hero banner component with:
- Editable title, description, and call-to-action button
- Editable hero image
- Gradient background (configurable)
- Smooth scroll animations
- Mobile-responsive design

**Editable Elements:**
- Hero title (text)
- Hero description (rich text)
- CTA button (link)
- Hero image (image)

**Configuration Options:**
- Background gradient
- Content alignment (left, center, right)

## Building and Deploying

1. Build the module:
   ```bash
   ./gradlew :modules:custom-fragment-collection:build
   ```

2. Deploy to Liferay DXP:
   ```bash
   ./gradlew :modules:custom-fragment-collection:deploy
   ```

   Or copy the generated JAR from `build/libs/` to your Liferay DXP `deploy` folder.

3. After deployment, the fragment collection will be available in:
   - **Site Administration** → **Site Builder** → **Page Fragments**
   - Look for "Custom Fragment Collection"

## Usage

1. Navigate to any page in your site
2. Click **Edit** to enter page editing mode
3. In the **Fragments and Widgets** panel, find **Custom Fragment Collection**
4. Drag the **Custom Hero Banner** fragment onto your page
5. Click on the fragment to edit its content and configuration

## Customization

To create additional fragments:

1. Create a new folder under `src/main/resources/fragments/`
2. Add the following files:
   - `fragment.json` - Fragment metadata
   - `index.html` - HTML template
   - `index.css` - CSS styles (optional)
   - `index.js` - JavaScript (optional)
   - `index.json` - Configuration schema (optional)
3. Rebuild and redeploy the module

