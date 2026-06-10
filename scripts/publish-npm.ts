import fs from "fs-extra";
import path from "path";
import { execSync } from "child_process";
import inquirer from "inquirer";
import chalk from "chalk";

async function publish() {
  console.log(chalk.cyan.bold("\n🚀 Project Brain NPM Publisher\n"));

  const { version, confirm } = await inquirer.prompt([
    {
      type: "input",
      name: "version",
      message: "What version are you publishing?",
      default: "0.1.0"
    },
    {
      type: "confirm",
      name: "confirm",
      message: "This will build all packages and attempt to publish them to NPM. Continue?",
      default: false
    }
  ]);

  if (!confirm) {
    console.log(chalk.yellow("Publishing cancelled."));
    return;
  }

  try {
    console.log(chalk.blue("\nBuilding project..."));
    execSync("npm run build", { stdio: "inherit" });

    const packagesDir = path.join(process.cwd(), "packages");
    const packages = fs.readdirSync(packagesDir);

    for (const pkg of packages) {
      const pkgPath = path.join(packagesDir, pkg);
      const pkgJsonPath = path.join(pkgPath, "package.json");

      if (fs.existsSync(pkgJsonPath)) {
        console.log(chalk.blue(`\nProcessing package: ${pkg}`));
        const pkgJson = fs.readJsonSync(pkgJsonPath);

        // Update version
        pkgJson.version = version;

        // Update internal @project-brain dependencies
        if (pkgJson.dependencies) {
          Object.keys(pkgJson.dependencies).forEach(dep => {
            if (dep.startsWith("@project-brain/")) {
              pkgJson.dependencies[dep] = version;
            }
          });
        }

        fs.writeJsonSync(pkgJsonPath, pkgJson, { spaces: 2 });

        console.log(chalk.blue(`Publishing ${pkgJson.name}...`));
        try {
           // We use --access public for scoped packages
           execSync("npm publish --access public", { cwd: pkgPath, stdio: "inherit" });
           console.log(chalk.green(`✓ Successfully published ${pkgJson.name}`));
        } catch (err) {
           console.error(chalk.red(`Failed to publish ${pkgJson.name}: ${err}`));
        }
      }
    }

    console.log(chalk.green.bold("\n✓ All packages processed!\n"));
  } catch (error) {
    console.error(chalk.red("\n✖ Publishing process failed:"), error);
  }
}

publish();
