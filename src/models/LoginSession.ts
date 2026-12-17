import Account from './Account.js';
import { DataTypes, Model } from 'sequelize';
import sequelize from '../sequelize.js';

class LoginSession extends Model {
    declare loginSessionId: number;
    declare account: number;
    // Is called loginSessionDate because otherwise the Date() function will be overwritten
    declare loginSessionDate: Date;
    declare expiresAt: Date;
    declare revoked: boolean;
    declare userAgent: string;
    declare ip: string;
    declare tokenHash: string;
}

LoginSession.init(
  {
    loginSessionId: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    account: { type: DataTypes.INTEGER, allowNull: false, references: { model: Account, key: 'accountId' } },
    loginSessionDate: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    revoked: { type: DataTypes.BOOLEAN, defaultValue: false, allowNull: false },
    userAgent: { type: DataTypes.STRING, allowNull: false },
    ip: { type: DataTypes.STRING, allowNull: false },
    tokenHash: { type: DataTypes.STRING, allowNull: false },
  },
{
  sequelize,
  modelName: 'LoginSession',
  tableName: 'LoginSession',
  timestamps: false,
});

export default LoginSession;
