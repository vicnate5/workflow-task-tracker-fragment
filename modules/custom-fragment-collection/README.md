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
        └── workflow-task-tracker/
            ├── fragment.json # Fragment metadata
            ├── index.html    # HTML template
            ├── index.css     # CSS styles
            ├── index.js      # JavaScript functionality
            └── index.json    # Fragment configuration schema
```

## Fragments Included

### Workflow Task Tracker

A workflow task tracking component with:
- Task tracking and management interface
- Editable content areas
- Configurable styling options
- Smooth animations
- Mobile-responsive design

**Editable Elements:**
- Title (text)
- Description (rich text)
- Action button (link)
- Image (image)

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

3. Create a ZIP file for import:
   ```bash
   ./gradlew :modules:custom-fragment-collection:createFragmentZip
   ```
   Or manually:
   ```bash
   cd modules/custom-fragment-collection/src/main/resources
   zip -r ../../../../custom-fragment-collection.zip fragments/
   ```
   This creates `custom-fragment-collection.zip` in the module root directory.

4. Import the fragment collection in the UI:
   - Navigate to **Design** → **Fragments**
   - Click the **Actions** button (three dots) on the Fragments sets section
   - Select **Import**
   - Choose **Upload** and select the `custom-fragment-collection.zip` file
   - Click **Import**
   - The collection will now appear in your fragments list

## Usage

1. Navigate to any page in your site
2. Click **Edit** to enter page editing mode
3. In the **Fragments and Widgets** panel, find **Custom Fragment Collection**
4. Drag the **Workflow Task Tracker** fragment onto your page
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

